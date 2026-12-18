-- Bonus credits (Welcome Mystery Box, gifts): never expire, spent before the plan meters.
ALTER TABLE public.user_credits ADD COLUMN IF NOT EXISTS bonus_credits integer NOT NULL DEFAULT 0;
