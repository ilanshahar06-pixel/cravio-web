-- Support tickets and staff accounts (Support and Moderator roles).
--
-- * Roles: 'admin', 'moderator', 'support' only. Nobody can grant themselves a role: roles and
--   staff profiles are written only by the server (service role) after it has checked that the
--   caller is the owner (super-admin, checked by email hash on the server) or an active admin.
-- * Each staff member signs in with their own account. No shared passwords; no password, key or
--   secret is ever stored here.
-- * A disabled staff profile switches every role of that person off at once.
-- * staff_audit_logs is append-only and readable only by admins (the owner reads it through the
--   server). Every time support opens a user's investigation view, the server writes a row first.
-- The app works before this runs: /support falls back to email, the staff console shows a
-- "database update needed" note. Safe to run more than once.

-- ---------- Roles ----------
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid NOT NULL,
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Replace whatever role check exists (e.g. the inline one from 20261226120000) with a named one.
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    WHERE con.conrelid = 'public.user_roles'::regclass AND con.contype = 'c'
  LOOP
    EXECUTE format('ALTER TABLE public.user_roles DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check CHECK (role IN ('admin', 'moderator', 'support'));

REVOKE ALL ON public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
DROP POLICY IF EXISTS "Read own roles" ON public.user_roles;
CREATE POLICY "Read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

-- ---------- Staff profiles ----------
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_code text NOT NULL UNIQUE CHECK (staff_code ~ '^[a-z0-9][a-z0-9_.-]{2,31}$'),
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 60),
  role text NOT NULL CHECK (role IN ('admin', 'moderator', 'support')),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  disabled_at timestamptz,
  CHECK (is_active OR disabled_at IS NOT NULL)
);
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.staff_profiles FROM anon, authenticated;
GRANT SELECT ON public.staff_profiles TO authenticated;
GRANT ALL ON public.staff_profiles TO service_role;
-- Staff see their own profile; nobody writes from the browser.
DROP POLICY IF EXISTS "Staff read own profile" ON public.staff_profiles;
CREATE POLICY "Staff read own profile" ON public.staff_profiles
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

-- ---------- Role checks (definer: they read roles without opening the tables) ----------
-- A role counts only while the person's staff profile (if any) is active.
CREATE OR REPLACE FUNCTION public.has_staff_role(uid uuid, roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT uid IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = uid AND r.role = ANY (roles))
    AND NOT EXISTS (SELECT 1 FROM public.staff_profiles s WHERE s.user_id = uid AND NOT s.is_active);
$$;

CREATE OR REPLACE FUNCTION public.is_support(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin', 'support']);
$$;

CREATE OR REPLACE FUNCTION public.is_moderator(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin', 'moderator']);
$$;

CREATE OR REPLACE FUNCTION public.is_staff_admin(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin']);
$$;

-- Any active staff member. Content reports (below) now use is_moderator, so support staff
-- never see the report queue through this wider check.
CREATE OR REPLACE FUNCTION public.is_staff(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin', 'moderator', 'support']);
$$;

REVOKE ALL ON FUNCTION public.has_staff_role(uuid, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_support(uuid), public.is_moderator(uuid), public.is_staff_admin(uuid), public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_staff_role(uuid, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_support(uuid), public.is_moderator(uuid), public.is_staff_admin(uuid), public.is_staff(uuid) TO authenticated, service_role;

-- ---------- Content reports: moderators (and admins) only ----------
DO $$
BEGIN
  IF to_regclass('public.content_reports') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Staff read reports" ON public.content_reports;
    CREATE POLICY "Staff read reports" ON public.content_reports
      FOR SELECT TO authenticated USING (public.is_moderator((select auth.uid())));
    DROP POLICY IF EXISTS "Staff update reports" ON public.content_reports;
    CREATE POLICY "Staff update reports" ON public.content_reports
      FOR UPDATE TO authenticated
      USING (public.is_moderator((select auth.uid())))
      WITH CHECK (public.is_moderator((select auth.uid())));
  END IF;
END $$;

-- ---------- Support tickets ----------
CREATE SEQUENCE IF NOT EXISTS public.support_ticket_no_seq START WITH 1001;

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text NOT NULL UNIQUE DEFAULT ('CRV-' || nextval('public.support_ticket_no_seq'::regclass)::text),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,           -- null for guests
  contact_email text NOT NULL CHECK (char_length(contact_email) <= 254 AND contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  category text NOT NULL CHECK (category IN ('bug', 'billing', 'account', 'content_report', 'other')),
  subject text NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 3 AND 120),
  creation_ref text CHECK (creation_ref IS NULL OR char_length(creation_ref) <= 300),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'waiting_user', 'resolved', 'closed')),
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_tickets_user_idx ON public.support_tickets (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_status_idx ON public.support_tickets (status, updated_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_email_idx ON public.support_tickets (lower(contact_email), created_at DESC);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_type text NOT NULL CHECK (sender_type IN ('user', 'staff', 'system')),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_messages_ticket_idx ON public.support_messages (ticket_id, created_at);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.support_tickets, public.support_messages FROM anon, authenticated;
-- Reads only (row-limited below). Every write goes through the server, which validates it.
GRANT SELECT ON public.support_tickets, public.support_messages TO authenticated;
GRANT ALL ON public.support_tickets, public.support_messages TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.support_ticket_no_seq TO service_role;

DROP POLICY IF EXISTS "Read own tickets" ON public.support_tickets;
CREATE POLICY "Read own tickets" ON public.support_tickets
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Support reads tickets" ON public.support_tickets;
CREATE POLICY "Support reads tickets" ON public.support_tickets
  FOR SELECT TO authenticated USING (public.is_support((select auth.uid())));

DROP POLICY IF EXISTS "Read own ticket messages" ON public.support_messages;
CREATE POLICY "Read own ticket messages" ON public.support_messages
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.user_id = (select auth.uid())
  ));
DROP POLICY IF EXISTS "Support reads ticket messages" ON public.support_messages;
CREATE POLICY "Support reads ticket messages" ON public.support_messages
  FOR SELECT TO authenticated USING (public.is_support((select auth.uid())));

-- ---------- Staff audit log (append-only) ----------
CREATE TABLE IF NOT EXISTS public.staff_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_user_id uuid NOT NULL,                       -- no foreign key: the log outlives accounts
  action text NOT NULL CHECK (action ~ '^[a-z][a-z_.]{2,59}$'),
  target_type text NOT NULL CHECK (char_length(target_type) BETWEEN 1 AND 40),
  target_id text CHECK (target_id IS NULL OR char_length(target_id) <= 200),
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(details) <= 8192),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_audit_logs_time_idx ON public.staff_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS staff_audit_logs_staff_idx ON public.staff_audit_logs (staff_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS staff_audit_logs_target_idx ON public.staff_audit_logs (target_type, target_id);

CREATE OR REPLACE FUNCTION public.staff_audit_append_only() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'staff_audit_logs is append-only';
END $$;
DROP TRIGGER IF EXISTS staff_audit_append_only ON public.staff_audit_logs;
CREATE TRIGGER staff_audit_append_only BEFORE UPDATE OR DELETE ON public.staff_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.staff_audit_append_only();
REVOKE ALL ON FUNCTION public.staff_audit_append_only() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.staff_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.staff_audit_logs FROM anon, authenticated;
GRANT SELECT ON public.staff_audit_logs TO authenticated;
GRANT SELECT, INSERT ON public.staff_audit_logs TO service_role;
DROP POLICY IF EXISTS "Admins read audit log" ON public.staff_audit_logs;
CREATE POLICY "Admins read audit log" ON public.staff_audit_logs
  FOR SELECT TO authenticated USING (public.is_staff_admin((select auth.uid())));

-- ---------- Finding an existing account by email (server only) ----------
CREATE OR REPLACE FUNCTION public.staff_find_user_by_email(p_email text)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
  SELECT u.id FROM auth.users u WHERE lower(u.email) = lower(btrim(p_email)) LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.staff_find_user_by_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_find_user_by_email(text) TO service_role;
