-- Content reports: anyone (signed in or not) can report a creation, shared link, Arcade game or
-- Marketplace item. Only admins (public.user_roles) can read or update reports.
-- The app works before this runs: the report window then points people to email support.

-- Roles, if they don't exist yet. Nobody can grant themselves a role from the browser.
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'moderator')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
DROP POLICY IF EXISTS "Read own roles" ON public.user_roles;
CREATE POLICY "Read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

-- Role check used by policies (definer, so it can read roles without opening the table).
CREATE OR REPLACE FUNCTION public.is_staff(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = uid AND r.role IN ('admin', 'moderator'));
$$;
REVOKE ALL ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('publish', 'share', 'arcade', 'marketplace')),
  target_id text NOT NULL CHECK (char_length(target_id) BETWEEN 1 AND 200),
  reason text NOT NULL CHECK (reason IN ('inappropriate', 'copyright', 'scam', 'broken')),
  details text CHECK (details IS NULL OR char_length(details) <= 1000),
  reporter_id uuid,                                   -- no foreign key: reports outlive accounts
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS content_reports_status_idx ON public.content_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS content_reports_target_idx ON public.content_reports (target_type, target_id);

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_reports FROM anon, authenticated;
GRANT INSERT (target_type, target_id, reason, details, reporter_id) ON public.content_reports TO anon, authenticated;
GRANT SELECT, UPDATE (status) ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;

-- Anyone may report; a signed-in reporter can only file as themselves, a visitor only anonymously.
DROP POLICY IF EXISTS "Anyone can report" ON public.content_reports;
CREATE POLICY "Anyone can report" ON public.content_reports
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'open'
    AND char_length(target_id) BETWEEN 1 AND 200
    AND (details IS NULL OR char_length(details) <= 1000)
    AND (reporter_id IS NULL OR reporter_id = (select auth.uid()))
  );

DROP POLICY IF EXISTS "Staff read reports" ON public.content_reports;
CREATE POLICY "Staff read reports" ON public.content_reports
  FOR SELECT TO authenticated USING (public.is_staff((select auth.uid())));

DROP POLICY IF EXISTS "Staff update reports" ON public.content_reports;
CREATE POLICY "Staff update reports" ON public.content_reports
  FOR UPDATE TO authenticated
  USING (public.is_staff((select auth.uid())))
  WITH CHECK (public.is_staff((select auth.uid())));

-- To make someone an admin (run by hand in the SQL editor, with their user id):
--   INSERT INTO public.user_roles (user_id, role) VALUES ('<user uuid>', 'admin');
