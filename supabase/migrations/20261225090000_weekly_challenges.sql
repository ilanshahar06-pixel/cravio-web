-- Weekly Challenges: one theme per week (Sunday 00:00 UTC reset), entries of published
-- creations, and votes. The app works before this runs (built-in theme, empty entries).

CREATE TABLE IF NOT EXISTS public.arcade_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_key date NOT NULL UNIQUE,                       -- the Sunday that starts the week
  theme text NOT NULL CHECK (char_length(theme) BETWEEN 1 AND 40),
  title text CHECK (title IS NULL OR char_length(title) <= 80),
  brief text CHECK (brief IS NULL OR char_length(brief) <= 280),
  voting_open boolean NOT NULL DEFAULT true,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.challenge_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.arcade_challenges(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (challenge_id, project_id)                    -- a creation enters a challenge once
);
CREATE INDEX IF NOT EXISTS challenge_entries_challenge_idx ON public.challenge_entries (challenge_id);

CREATE TABLE IF NOT EXISTS public.challenge_votes (
  entry_id uuid NOT NULL REFERENCES public.challenge_entries(id) ON DELETE CASCADE,
  voter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (entry_id, voter_id)                     -- no duplicate votes
);
CREATE INDEX IF NOT EXISTS challenge_votes_voter_idx ON public.challenge_votes (voter_id);

-- Entries must be the entrant's own published creation, while the challenge runs.
CREATE OR REPLACE FUNCTION public.challenge_entry_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = NEW.project_id AND p.owner_id = NEW.user_id AND p.is_published) THEN
    RAISE EXCEPTION 'challenge entry must be your own published creation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.arcade_challenges c WHERE c.id = NEW.challenge_id AND now() < c.ends_at) THEN
    RAISE EXCEPTION 'challenge has ended';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS challenge_entry_guard ON public.challenge_entries;
CREATE TRIGGER challenge_entry_guard BEFORE INSERT ON public.challenge_entries
  FOR EACH ROW EXECUTE FUNCTION public.challenge_entry_guard();

-- No voting for your own entry, and only while voting is open.
CREATE OR REPLACE FUNCTION public.challenge_vote_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.challenge_entries e WHERE e.id = NEW.entry_id AND e.user_id = NEW.voter_id) THEN
    RAISE EXCEPTION 'cannot vote for your own entry';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.challenge_entries e JOIN public.arcade_challenges c ON c.id = e.challenge_id
    WHERE e.id = NEW.entry_id AND c.voting_open AND now() < c.ends_at
  ) THEN
    RAISE EXCEPTION 'voting is closed';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS challenge_vote_guard ON public.challenge_votes;
CREATE TRIGGER challenge_vote_guard BEFORE INSERT ON public.challenge_votes
  FOR EACH ROW EXECUTE FUNCTION public.challenge_vote_guard();

ALTER TABLE public.arcade_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_votes ENABLE ROW LEVEL SECURITY;

-- Challenges and entries are public to read; only the server schedules challenges.
DROP POLICY IF EXISTS "challenges are public" ON public.arcade_challenges;
CREATE POLICY "challenges are public" ON public.arcade_challenges FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "entries are public" ON public.challenge_entries;
CREATE POLICY "entries are public" ON public.challenge_entries FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "enter own creation" ON public.challenge_entries;
CREATE POLICY "enter own creation" ON public.challenge_entries FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "withdraw own entry" ON public.challenge_entries;
CREATE POLICY "withdraw own entry" ON public.challenge_entries FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Votes: people see, add and remove only their own (who voted for whom stays private; the
-- server counts votes with the service role).
DROP POLICY IF EXISTS "votes are public" ON public.challenge_votes;
DROP POLICY IF EXISTS "read own votes" ON public.challenge_votes;
CREATE POLICY "read own votes" ON public.challenge_votes FOR SELECT TO authenticated USING (voter_id = auth.uid());
DROP POLICY IF EXISTS "cast own vote" ON public.challenge_votes;
CREATE POLICY "cast own vote" ON public.challenge_votes FOR INSERT TO authenticated WITH CHECK (voter_id = auth.uid());
DROP POLICY IF EXISTS "remove own vote" ON public.challenge_votes;
CREATE POLICY "remove own vote" ON public.challenge_votes FOR DELETE TO authenticated USING (
  voter_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.challenge_entries e JOIN public.arcade_challenges c ON c.id = e.challenge_id
    WHERE e.id = entry_id AND c.voting_open AND now() < c.ends_at
  )
);

REVOKE ALL ON public.arcade_challenges, public.challenge_entries, public.challenge_votes FROM anon, authenticated;
GRANT SELECT ON public.arcade_challenges TO anon, authenticated;
GRANT SELECT ON public.challenge_entries TO anon;
GRANT SELECT, INSERT, DELETE ON public.challenge_entries, public.challenge_votes TO authenticated;
GRANT ALL ON public.arcade_challenges, public.challenge_entries, public.challenge_votes TO service_role;
REVOKE ALL ON FUNCTION public.challenge_entry_guard(), public.challenge_vote_guard() FROM PUBLIC;
