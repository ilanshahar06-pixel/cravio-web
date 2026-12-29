-- "Challenge a friend": a short link (/c/<code>) with a score to beat, and everyone's attempts.
-- Names come from creator_profiles at creation time; no emails are stored or shown. Everyone may
-- read challenges and attempts (they are meant to be shared); every write goes through the server,
-- and triggers here enforce expiry and rate limits. The app shows "coming soon" before this runs.
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS public.score_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[2-9A-HJKMNP-Z]{8}$'),
  -- Exactly one of: an Arcade catalog game, or a published creation.
  game_key text CHECK (game_key ~ '^[A-Za-z0-9:_-]{1,80}$'),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  creator_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_name text NOT NULL CHECK (char_length(btrim(creator_name)) BETWEEN 1 AND 60),
  target_score integer NOT NULL CHECK (target_score BETWEEN 0 AND 1000000000),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  CHECK ((game_key IS NULL) <> (project_id IS NULL)),
  CHECK (expires_at > created_at AND expires_at <= created_at + interval '30 days')
);
CREATE INDEX IF NOT EXISTS score_challenges_creator_idx ON public.score_challenges (creator_user_id, created_at DESC);

-- At most 30 new challenges an hour per person.
CREATE OR REPLACE FUNCTION public.score_challenge_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.score_challenges WHERE creator_user_id = NEW.creator_user_id AND created_at > now() - interval '1 hour') >= 30 THEN
    RAISE EXCEPTION 'challenge_rate_limited';
  END IF;
  NEW.created_at := now();
  IF NEW.expires_at IS NULL OR NEW.expires_at > now() + interval '30 days' THEN
    NEW.expires_at := now() + interval '7 days';
  END IF;
  NEW.creator_name := btrim(NEW.creator_name);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS score_challenge_guard ON public.score_challenges;
CREATE TRIGGER score_challenge_guard BEFORE INSERT ON public.score_challenges
  FOR EACH ROW EXECUTE FUNCTION public.score_challenge_guard();

CREATE TABLE IF NOT EXISTS public.score_challenge_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.score_challenges(id) ON DELETE CASCADE,
  challenger_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,  -- signed-in players only
  challenger_name text NOT NULL CHECK (char_length(btrim(challenger_name)) BETWEEN 1 AND 60),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 1000000000),
  beat_target boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS score_challenge_attempts_board_idx ON public.score_challenge_attempts (challenge_id, score DESC, created_at);
CREATE INDEX IF NOT EXISTS score_challenge_attempts_user_idx ON public.score_challenge_attempts (challenger_user_id, created_at DESC);

-- Open challenges only, never the creator's own, at most 60 attempts an hour per person;
-- beat_target is worked out here, not taken from the caller.
CREATE OR REPLACE FUNCTION public.score_challenge_attempt_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ch public.score_challenges%ROWTYPE;
BEGIN
  SELECT * INTO ch FROM public.score_challenges WHERE id = NEW.challenge_id;
  IF NOT FOUND OR ch.expires_at <= now() THEN
    RAISE EXCEPTION 'challenge_closed';
  END IF;
  IF ch.creator_user_id = NEW.challenger_user_id THEN
    RAISE EXCEPTION 'challenge_own';
  END IF;
  IF (SELECT count(*) FROM public.score_challenge_attempts WHERE challenger_user_id = NEW.challenger_user_id AND created_at > now() - interval '1 hour') >= 60 THEN
    RAISE EXCEPTION 'challenge_rate_limited';
  END IF;
  NEW.beat_target := NEW.score > ch.target_score;
  NEW.challenger_name := btrim(NEW.challenger_name);
  NEW.created_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS score_challenge_attempt_guard ON public.score_challenge_attempts;
CREATE TRIGGER score_challenge_attempt_guard BEFORE INSERT ON public.score_challenge_attempts
  FOR EACH ROW EXECUTE FUNCTION public.score_challenge_attempt_guard();

ALTER TABLE public.score_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.score_challenge_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "challenges are public" ON public.score_challenges;
CREATE POLICY "challenges are public" ON public.score_challenges FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "challenge attempts are public" ON public.score_challenge_attempts;
CREATE POLICY "challenge attempts are public" ON public.score_challenge_attempts FOR SELECT TO anon, authenticated USING (true);

-- Reads only for the public; no direct writes (the server writes with the service role).
REVOKE ALL ON public.score_challenges FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.score_challenge_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, code, game_key, project_id, creator_name, target_score, created_at, expires_at) ON public.score_challenges TO anon, authenticated;
GRANT SELECT (id, challenge_id, challenger_name, score, beat_target, created_at) ON public.score_challenge_attempts TO anon, authenticated;
GRANT ALL ON public.score_challenges TO service_role;
GRANT ALL ON public.score_challenge_attempts TO service_role;
-- The guards run only as triggers.
REVOKE ALL ON FUNCTION public.score_challenge_guard(), public.score_challenge_attempt_guard() FROM PUBLIC, anon, authenticated;
