-- Neon Cyber Strike cloud leaderboard: each player's best run. Everyone can read it; scores are
-- written only by the server, after a plausibility check of score, level and play time.
CREATE TABLE IF NOT EXISTS public.flagship_scores (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Pilot',
  score integer NOT NULL CHECK (score >= 0),
  level integer NOT NULL CHECK (level BETWEEN 1 AND 20),
  seconds integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS flagship_scores_score_idx ON public.flagship_scores (score DESC);
ALTER TABLE public.flagship_scores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "flagship_scores_read" ON public.flagship_scores;
CREATE POLICY "flagship_scores_read" ON public.flagship_scores FOR SELECT USING (true);
