-- Credit plans: weekly and monthly usage counters, and the choice made when a plan's credits run out.
ALTER TABLE public.user_credits
  ADD COLUMN IF NOT EXISTS week_used integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS week_key text,
  ADD COLUMN IF NOT EXISTS month_used integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS month_key text,
  ADD COLUMN IF NOT EXISTS overage text,
  ADD COLUMN IF NOT EXISTS overage_key text,
  ADD COLUMN IF NOT EXISTS overage_used integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS plan_since timestamptz;
