ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS white_label boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS thumbnail_url text;

ALTER TABLE public.creator_profiles
  ADD COLUMN IF NOT EXISTS bio text;

-- Public creator identities expose only public profile columns. Referral and reward fields
-- remain available to the server and to owner-scoped server functions, not to direct table reads.
REVOKE SELECT ON public.creator_profiles FROM anon, authenticated;
GRANT SELECT (user_id, display_name, verified, flagship_creator, top5_weeks, top5_streak, total_views, created_at, bio)
  ON public.creator_profiles TO anon, authenticated;

CREATE TABLE IF NOT EXISTS public.game_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  game_key text NOT NULL CHECK (game_key ~ '^[A-Za-z0-9:_-]{1,80}$'),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  score integer,
  seconds integer,
  CHECK (score IS NULL OR score BETWEEN 0 AND 1000000000),
  CHECK (seconds IS NULL OR seconds BETWEEN 0 AND 21600),
  CHECK ((ended_at IS NULL) = (score IS NULL))
);
CREATE INDEX IF NOT EXISTS game_runs_user_idx ON public.game_runs (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS game_runs_game_idx ON public.game_runs (game_key, started_at DESC);
ALTER TABLE public.game_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_runs FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.game_runs TO service_role;

CREATE TABLE IF NOT EXISTS public.arcade_game_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_key text NOT NULL CHECK (game_key ~ '^[A-Za-z0-9:_-]{1,80}$'),
  user_id uuid NOT NULL,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 1000000000),
  run_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.arcade_game_scores ADD COLUMN IF NOT EXISTS run_id uuid;
CREATE INDEX IF NOT EXISTS arcade_game_scores_run_idx ON public.arcade_game_scores (run_id);
ALTER TABLE public.arcade_game_scores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "scores are public" ON public.arcade_game_scores;
CREATE POLICY "scores are public" ON public.arcade_game_scores FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "submit own score" ON public.arcade_game_scores;
REVOKE ALL ON public.arcade_game_scores FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.arcade_game_scores TO anon, authenticated;
GRANT ALL ON public.arcade_game_scores TO service_role;

-- Public follower counts are an aggregate projection; the private follow rows stay owner-scoped.
CREATE TABLE IF NOT EXISTS public.creator_follow_counts (
  creator_id uuid PRIMARY KEY,
  follower_count bigint NOT NULL DEFAULT 0 CHECK (follower_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.creator_follow_counts TO anon, authenticated;
GRANT ALL ON public.creator_follow_counts TO service_role;
ALTER TABLE public.creator_follow_counts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public follower counts" ON public.creator_follow_counts;
CREATE POLICY "Public follower counts" ON public.creator_follow_counts FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.creator_follow_counts (creator_id, follower_count)
SELECT creator_id, count(*) FROM public.creator_follows GROUP BY creator_id
ON CONFLICT (creator_id) DO UPDATE SET follower_count = EXCLUDED.follower_count, updated_at = now();

CREATE OR REPLACE FUNCTION public.sync_creator_follow_count() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.creator_follow_counts (creator_id, follower_count, updated_at)
    VALUES (NEW.creator_id, 1, now())
    ON CONFLICT (creator_id) DO UPDATE SET
      follower_count = public.creator_follow_counts.follower_count + 1,
      updated_at = now();
    RETURN NEW;
  END IF;
  UPDATE public.creator_follow_counts
    SET follower_count = greatest(0, follower_count - 1), updated_at = now()
    WHERE creator_id = OLD.creator_id;
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS creator_follow_count_sync ON public.creator_follows;
CREATE TRIGGER creator_follow_count_sync
AFTER INSERT OR DELETE ON public.creator_follows
FOR EACH ROW EXECUTE FUNCTION public.sync_creator_follow_count();
REVOKE ALL ON FUNCTION public.sync_creator_follow_count() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.creator_follower_count(creator uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT coalesce((SELECT follower_count FROM public.creator_follow_counts WHERE creator_id = $1), 0)::bigint;
$$;
REVOKE ALL ON FUNCTION public.creator_follower_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.creator_follower_count(uuid) TO anon, authenticated, service_role;

-- A project thumbnail must be the owner's own generated file for that exact project.
CREATE OR REPLACE FUNCTION public.guard_project_thumbnail() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.thumbnail_url IS NOT NULL AND coalesce(auth.role(), '') <> 'service_role' THEN
    IF auth.uid() IS NULL OR NEW.owner_id <> auth.uid() OR NEW.thumbnail_url !~ ('^https://[^/]+/storage/v1/object/public/covers/' || auth.uid()::text || '/thumb-' || NEW.id::text || '\.jpg(\?.*)?$') THEN
      RAISE EXCEPTION 'invalid thumbnail';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS project_thumbnail_guard ON public.projects;
CREATE TRIGGER project_thumbnail_guard
BEFORE INSERT OR UPDATE OF thumbnail_url ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.guard_project_thumbnail();
REVOKE ALL ON FUNCTION public.guard_project_thumbnail() FROM PUBLIC, anon, authenticated;
