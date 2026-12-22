-- Stripe payments: the Stripe customer and subscription of each paying account, and the events
-- already handled (Stripe can send one more than once).
ALTER TABLE public.user_credits
  ADD COLUMN IF NOT EXISTS stripe_customer_id text,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
  ADD COLUMN IF NOT EXISTS billing_interval text;
CREATE INDEX IF NOT EXISTS user_credits_stripe_customer_idx ON public.user_credits (stripe_customer_id);

CREATE TABLE IF NOT EXISTS public.stripe_events (
  id text PRIMARY KEY,
  type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.stripe_events ENABLE ROW LEVEL SECURITY;
-- No policies: only the server (service role) reads and writes it.
