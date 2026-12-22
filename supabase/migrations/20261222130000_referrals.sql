-- Referrals: "invite a friend, you both get a gift".
-- The inviter gets a week of Pro (a month on every 5th friend) once the friend signs up and makes a first
-- creation; the friend gets 10 credits and a Mystery Box with a guaranteed prize.

ALTER TABLE public.creator_profiles
  ADD COLUMN IF NOT EXISTS referral_code text,
  ADD COLUMN IF NOT EXISTS referred_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS referral_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS referral_pro_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS referral_credits integer NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS creator_profiles_referral_code_key ON public.creator_profiles (referral_code);

-- Only the server may change referral fields, whatever other policies allow on the row.
CREATE OR REPLACE FUNCTION public.guard_referral_fields() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.referral_code := NULL; NEW.referred_by := NULL;
      NEW.referral_count := 0; NEW.referral_pro_days := 0; NEW.referral_credits := 0;
    ELSE
      NEW.referral_code := OLD.referral_code; NEW.referred_by := OLD.referred_by;
      NEW.referral_count := OLD.referral_count; NEW.referral_pro_days := OLD.referral_pro_days;
      NEW.referral_credits := OLD.referral_credits;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS creator_profiles_guard_referral ON public.creator_profiles;
CREATE TRIGGER creator_profiles_guard_referral BEFORE INSERT OR UPDATE ON public.creator_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_referral_fields();

-- One row per invited account. Device and network are stored only as hashes, to stop repeat sign-ups.
CREATE TABLE IF NOT EXISTS public.referrals (
  referred_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  referrer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL,
  device_hash text NOT NULL,
  ip_hash text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'rewarded')),
  reward_days integer NOT NULL DEFAULT 0,
  reward_credits integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  rewarded_at timestamptz,
  CHECK (referrer_id <> referred_id)
);
CREATE INDEX IF NOT EXISTS referrals_referrer_idx ON public.referrals (referrer_id, status);
CREATE INDEX IF NOT EXISTS referrals_device_idx ON public.referrals (device_hash);
CREATE INDEX IF NOT EXISTS referrals_ip_idx ON public.referrals (ip_hash, created_at);
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
-- No policies: only the server (service role) reads and writes referrals.

-- Account alerts that are not about a creation (e.g. "a friend joined through you").
CREATE TABLE IF NOT EXISTS public.user_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_alerts_user_idx ON public.user_alerts (user_id, created_at DESC);
ALTER TABLE public.user_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own alerts readable" ON public.user_alerts;
CREATE POLICY "own alerts readable" ON public.user_alerts FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "own alerts mark read" ON public.user_alerts;
CREATE POLICY "own alerts mark read" ON public.user_alerts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
REVOKE UPDATE ON public.user_alerts FROM authenticated;
GRANT UPDATE (read_at) ON public.user_alerts TO authenticated;
