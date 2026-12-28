-- Staff roles 3, 4 and 5: community_manager, billing and admin (senior admin), plus the support
-- quality-of-life pieces. Needs 20261228100000_support_and_staff.sql first. Safe to run twice.
--
-- * The owner (super-admin) is checked on the server by email hash and is NOT a role here.
-- * Every role now needs BOTH a user_roles row AND an active staff_profiles row.
-- * Billing compensation credits are capped per billing staff member per UTC day. The cap is
--   enforced atomically by grant_compensation_credits (row lock on the caps row), callable only
--   by the server. Caps are set by the owner through the server; nobody can raise their own.
-- * staff_audit_logs stays append-only for everyone.

-- ---------- Roles ----------
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid = 'public.user_roles'::regclass AND contype = 'c' LOOP
    EXECUTE format('ALTER TABLE public.user_roles DROP CONSTRAINT %I', c.conname);
  END LOOP;
  FOR c IN SELECT conname FROM pg_constraint
           WHERE conrelid = 'public.staff_profiles'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%role%' LOOP
    EXECUTE format('ALTER TABLE public.staff_profiles DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check CHECK (role IN ('admin', 'moderator', 'support', 'community_manager', 'billing'));
ALTER TABLE public.staff_profiles
  ADD CONSTRAINT staff_profiles_role_check CHECK (role IN ('admin', 'moderator', 'support', 'community_manager', 'billing'));

-- ---------- Role checks: a role row AND an active staff profile ----------
CREATE OR REPLACE FUNCTION public.has_staff_role(uid uuid, roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT uid IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = uid AND r.role = ANY (roles))
    AND EXISTS (SELECT 1 FROM public.staff_profiles s WHERE s.user_id = uid AND s.is_active);
$$;

CREATE OR REPLACE FUNCTION public.is_admin(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin']);
$$;
CREATE OR REPLACE FUNCTION public.is_staff_admin(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin(uid);
$$;
CREATE OR REPLACE FUNCTION public.is_community_manager(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin', 'community_manager']);
$$;
CREATE OR REPLACE FUNCTION public.is_billing(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin', 'billing']);
$$;
-- is_support and is_moderator (admin + their own role) keep their definitions and now inherit the
-- active-profile requirement through has_staff_role.
CREATE OR REPLACE FUNCTION public.is_staff(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_staff_role(uid, ARRAY['admin', 'moderator', 'support', 'community_manager', 'billing']);
$$;

REVOKE ALL ON FUNCTION public.is_admin(uuid), public.is_community_manager(uuid), public.is_billing(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid), public.is_community_manager(uuid), public.is_billing(uuid) TO authenticated, service_role;

-- ---------- Billing staff read billing tickets only ----------
DROP POLICY IF EXISTS "Billing reads billing tickets" ON public.support_tickets;
CREATE POLICY "Billing reads billing tickets" ON public.support_tickets
  FOR SELECT TO authenticated USING (category = 'billing' AND public.is_billing((select auth.uid())));
DROP POLICY IF EXISTS "Billing reads billing ticket messages" ON public.support_messages;
CREATE POLICY "Billing reads billing ticket messages" ON public.support_messages
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id = ticket_id AND t.category = 'billing' AND public.is_billing((select auth.uid()))
  ));

-- ---------- Compensation caps and grants ----------
CREATE TABLE IF NOT EXISTS public.billing_compensation_caps (
  staff_user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_cap integer NOT NULL DEFAULT 50 CHECK (daily_cap BETWEEN 0 AND 1000),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.billing_compensation_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_user_id uuid NOT NULL,                        -- no foreign keys: grants outlive accounts
  target_user_id uuid NOT NULL,
  amount integer NOT NULL CHECK (amount BETWEEN 1 AND 500),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 5 AND 500),
  ticket_code text CHECK (ticket_code IS NULL OR ticket_code ~ '^CRV-[0-9]{3,9}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (staff_user_id <> target_user_id)
);
CREATE INDEX IF NOT EXISTS billing_grants_staff_day_idx ON public.billing_compensation_grants (staff_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS billing_grants_target_idx ON public.billing_compensation_grants (target_user_id, created_at DESC);

ALTER TABLE public.billing_compensation_caps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_compensation_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.billing_compensation_caps, public.billing_compensation_grants FROM anon, authenticated;
GRANT SELECT ON public.billing_compensation_caps, public.billing_compensation_grants TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.billing_compensation_caps TO service_role;
GRANT SELECT, INSERT ON public.billing_compensation_grants TO service_role;

DROP POLICY IF EXISTS "Staff read own cap" ON public.billing_compensation_caps;
CREATE POLICY "Staff read own cap" ON public.billing_compensation_caps
  FOR SELECT TO authenticated USING ((select auth.uid()) = staff_user_id AND public.is_billing((select auth.uid())));
DROP POLICY IF EXISTS "Billing reads grants" ON public.billing_compensation_grants;
CREATE POLICY "Billing reads grants" ON public.billing_compensation_grants
  FOR SELECT TO authenticated USING (public.is_billing((select auth.uid())));

-- Grants are a ledger: never changed or removed.
CREATE OR REPLACE FUNCTION public.billing_grants_append_only() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'billing_compensation_grants is append-only';
END $$;
DROP TRIGGER IF EXISTS billing_grants_append_only ON public.billing_compensation_grants;
CREATE TRIGGER billing_grants_append_only BEFORE UPDATE OR DELETE ON public.billing_compensation_grants
  FOR EACH ROW EXECUTE FUNCTION public.billing_grants_append_only();
REVOKE ALL ON FUNCTION public.billing_grants_append_only() FROM PUBLIC, anon, authenticated;

-- One grant, atomically: lock the staff member's cap row, check today's total (UTC), record the
-- grant and add the bonus credits. Returns the cap left today (NULL when uncapped: the owner).
-- Raises 'cap_exceeded', 'invalid_grant' or 'no_credit_row'. Server (service role) only.
CREATE OR REPLACE FUNCTION public.grant_compensation_credits(
  p_staff uuid, p_target uuid, p_amount integer, p_reason text, p_ticket text, p_capped boolean
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cap integer;
  v_used integer;
BEGIN
  IF p_staff IS NULL OR p_target IS NULL OR p_staff = p_target
     OR p_amount IS NULL OR p_amount < 1 OR p_amount > 500
     OR char_length(btrim(coalesce(p_reason, ''))) NOT BETWEEN 5 AND 500 THEN
    RAISE EXCEPTION 'invalid_grant';
  END IF;

  INSERT INTO public.billing_compensation_caps (staff_user_id) VALUES (p_staff) ON CONFLICT (staff_user_id) DO NOTHING;
  SELECT daily_cap INTO v_cap FROM public.billing_compensation_caps WHERE staff_user_id = p_staff FOR UPDATE;
  SELECT coalesce(sum(amount), 0) INTO v_used FROM public.billing_compensation_grants
    WHERE staff_user_id = p_staff AND created_at >= (date_trunc('day', now() AT TIME ZONE 'utc') AT TIME ZONE 'utc');
  IF p_capped AND v_used + p_amount > v_cap THEN
    RAISE EXCEPTION 'cap_exceeded';
  END IF;

  UPDATE public.user_credits SET bonus_credits = bonus_credits + p_amount, updated_at = now() WHERE user_id = p_target;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'no_credit_row';
  END IF;
  INSERT INTO public.billing_compensation_grants (staff_user_id, target_user_id, amount, reason, ticket_code)
    VALUES (p_staff, p_target, p_amount, btrim(p_reason), p_ticket);

  RETURN CASE WHEN p_capped THEN v_cap - v_used - p_amount ELSE NULL END;
END $$;
REVOKE ALL ON FUNCTION public.grant_compensation_credits(uuid, uuid, integer, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_compensation_credits(uuid, uuid, integer, text, text, boolean) TO service_role;

-- ---------- Verified creators: only the server may change the badge ----------
ALTER TABLE public.creator_profiles ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false;
ALTER TABLE public.creator_profiles ADD COLUMN IF NOT EXISTS verified_at timestamptz;

CREATE OR REPLACE FUNCTION public.creator_verified_guard() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('service_role', 'postgres', 'supabase_admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.verified := false;
      NEW.verified_at := NULL;
    ELSE
      NEW.verified := OLD.verified;
      NEW.verified_at := OLD.verified_at;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS creator_verified_guard ON public.creator_profiles;
CREATE TRIGGER creator_verified_guard BEFORE INSERT OR UPDATE ON public.creator_profiles
  FOR EACH ROW EXECUTE FUNCTION public.creator_verified_guard();
REVOKE ALL ON FUNCTION public.creator_verified_guard() FROM PUBLIC, anon, authenticated;

-- ---------- Weekly Challenges: hide an invalid entry ----------
ALTER TABLE public.challenge_entries ADD COLUMN IF NOT EXISTS hidden boolean NOT NULL DEFAULT false;
DROP POLICY IF EXISTS "entries are public" ON public.challenge_entries;
CREATE POLICY "entries are public" ON public.challenge_entries FOR SELECT TO anon, authenticated USING (NOT hidden);
