-- Staff accounts that sign in with a username and password (no personal email needed), a forced
-- password change on first sign-in, and sign-in throttling. Only the server (service role) writes
-- any of it; the owner manages accounts through the app. Safe to run more than once.
-- Needs 20261228100000_support_and_staff.sql (#8) and 20261228110000_staff_roles_3_4_5.sql (#9).

ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS username text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS disabled_at timestamptz;
DO $$ BEGIN
  ALTER TABLE public.staff_profiles ADD CONSTRAINT staff_profiles_username_format
    CHECK (username IS NULL OR (username = lower(username) AND username ~ '^[a-z0-9][a-z0-9_.-]{2,31}$'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE UNIQUE INDEX IF NOT EXISTS staff_profiles_username_uniq ON public.staff_profiles (username) WHERE username IS NOT NULL;

-- A disabled account (is_active = false) has no staff access at all: has_staff_role already needs
-- an active profile; an account that still has to change its first password counts as inactive too.
CREATE OR REPLACE FUNCTION public.has_staff_role(uid uuid, roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT uid IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = uid AND r.role = ANY (roles))
    AND EXISTS (SELECT 1 FROM public.staff_profiles s WHERE s.user_id = uid AND s.is_active AND NOT s.must_change_password);
$$;
REVOKE ALL ON FUNCTION public.has_staff_role(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_staff_role(uuid, text[]) TO authenticated, service_role;

-- Failed username sign-ins per username in a 15-minute window (no IP addresses stored).
CREATE TABLE IF NOT EXISTS public.staff_login_attempts (
  username text PRIMARY KEY CHECK (char_length(username) BETWEEN 1 AND 64),
  window_start timestamptz NOT NULL DEFAULT now(),
  failures integer NOT NULL DEFAULT 0 CHECK (failures >= 0)
);
ALTER TABLE public.staff_login_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.staff_login_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.staff_login_attempts TO service_role;

-- Records one sign-in result atomically and returns the failures in the current window
-- (a success clears them).
CREATE OR REPLACE FUNCTION public.staff_login_register(p_username text, p_failed boolean)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n integer;
BEGIN
  IF NOT p_failed THEN
    DELETE FROM public.staff_login_attempts WHERE username = p_username;
    RETURN 0;
  END IF;
  INSERT INTO public.staff_login_attempts AS a (username, window_start, failures)
  VALUES (left(p_username, 64), now(), 1)
  ON CONFLICT (username) DO UPDATE SET
    failures = CASE WHEN a.window_start < now() - interval '15 minutes' THEN 1 ELSE a.failures + 1 END,
    window_start = CASE WHEN a.window_start < now() - interval '15 minutes' THEN now() ELSE a.window_start END
  RETURNING failures INTO n;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.staff_login_register(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_login_register(text, boolean) TO service_role;

-- staff_profiles stays read-only from the browser (own row only, from #8); the owner manages it
-- through the server.
REVOKE INSERT, UPDATE, DELETE ON public.staff_profiles FROM anon, authenticated;
GRANT ALL ON public.staff_profiles TO service_role;
