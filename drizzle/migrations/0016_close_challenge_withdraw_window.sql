-- Audit fix for 20261225090000_weekly_challenges.sql: an entry could be withdrawn after the
-- challenge ended, which would change a finished week's standings. Withdrawing now works only
-- while the challenge is running. Safe to run more than once.

DROP POLICY IF EXISTS "withdraw own entry" ON public.challenge_entries;
CREATE POLICY "withdraw own entry" ON public.challenge_entries FOR DELETE TO authenticated USING (
  user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.arcade_challenges c WHERE c.id = challenge_id AND now() < c.ends_at
  )
);
