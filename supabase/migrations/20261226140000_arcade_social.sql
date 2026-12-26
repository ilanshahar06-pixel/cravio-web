-- Shared Arcade data: comments and top scores on Arcade games, and Like / Remix alerts for
-- creators. Nothing here stores or shows an email: names come from creator_profiles.
-- The app works before this runs (the panels show "coming soon"). Safe to run more than once.

-- ---------- Comments ----------
CREATE TABLE IF NOT EXISTS public.arcade_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_key text NOT NULL CHECK (game_key ~ '^[A-Za-z0-9:_-]{1,80}$'),  -- catalog id or creation id
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS arcade_comments_game_idx ON public.arcade_comments (game_key, created_at DESC);
CREATE INDEX IF NOT EXISTS arcade_comments_user_idx ON public.arcade_comments (user_id, created_at DESC);

-- At most 10 comments in 10 minutes per person.
CREATE OR REPLACE FUNCTION public.arcade_comment_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.arcade_comments WHERE user_id = NEW.user_id AND created_at > now() - interval '10 minutes') >= 10 THEN
    RAISE EXCEPTION 'comment rate limit';
  END IF;
  NEW.body := btrim(NEW.body);
  NEW.created_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS arcade_comment_guard ON public.arcade_comments;
CREATE TRIGGER arcade_comment_guard BEFORE INSERT ON public.arcade_comments
  FOR EACH ROW EXECUTE FUNCTION public.arcade_comment_guard();

ALTER TABLE public.arcade_comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "comments are public" ON public.arcade_comments;
CREATE POLICY "comments are public" ON public.arcade_comments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "comment as yourself" ON public.arcade_comments;
CREATE POLICY "comment as yourself" ON public.arcade_comments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "delete own comment" ON public.arcade_comments;
CREATE POLICY "delete own comment" ON public.arcade_comments FOR DELETE TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.arcade_comments FROM anon, authenticated;
GRANT SELECT ON public.arcade_comments TO anon, authenticated;
GRANT INSERT (game_key, body) ON public.arcade_comments TO authenticated;
GRANT DELETE ON public.arcade_comments TO authenticated;
GRANT ALL ON public.arcade_comments TO service_role;

-- ---------- Scores ----------
CREATE TABLE IF NOT EXISTS public.arcade_game_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_key text NOT NULL CHECK (game_key ~ '^[A-Za-z0-9:_-]{1,80}$'),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 1000000000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS arcade_game_scores_top_idx ON public.arcade_game_scores (game_key, score DESC, created_at);
CREATE INDEX IF NOT EXISTS arcade_game_scores_user_idx ON public.arcade_game_scores (user_id, created_at DESC);

-- At most 60 scores an hour per person (a run takes longer than a minute in every game).
CREATE OR REPLACE FUNCTION public.arcade_score_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.arcade_game_scores WHERE user_id = NEW.user_id AND created_at > now() - interval '1 hour') >= 60 THEN
    RAISE EXCEPTION 'score rate limit';
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS arcade_score_guard ON public.arcade_game_scores;
CREATE TRIGGER arcade_score_guard BEFORE INSERT ON public.arcade_game_scores
  FOR EACH ROW EXECUTE FUNCTION public.arcade_score_guard();

ALTER TABLE public.arcade_game_scores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "scores are public" ON public.arcade_game_scores;
CREATE POLICY "scores are public" ON public.arcade_game_scores FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "submit own score" ON public.arcade_game_scores;
CREATE POLICY "submit own score" ON public.arcade_game_scores FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND score BETWEEN 0 AND 1000000000);

REVOKE ALL ON public.arcade_game_scores FROM anon, authenticated;
GRANT SELECT ON public.arcade_game_scores TO anon, authenticated;
GRANT INSERT (game_key, score) ON public.arcade_game_scores TO authenticated;
GRANT ALL ON public.arcade_game_scores TO service_role;

-- ---------- Remixes (written by the server when someone remixes a published creation) ----------
CREATE TABLE IF NOT EXISTS public.creation_remixes (
  remix_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  remixer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS creation_remixes_source_idx ON public.creation_remixes (source_id);
ALTER TABLE public.creation_remixes ENABLE ROW LEVEL SECURITY;
-- No policies: only the server (service role) reads and writes remixes.
REVOKE ALL ON public.creation_remixes FROM anon, authenticated;
GRANT ALL ON public.creation_remixes TO service_role;

-- ---------- Like / Remix alerts for the creation's owner ----------
CREATE TABLE IF NOT EXISTS public.creator_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('like', 'remix')),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  project_name text NOT NULL,
  publish_slug text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (recipient_id, actor_id, project_id, kind)   -- un-like / re-like never notifies twice
);
CREATE INDEX IF NOT EXISTS creator_activity_recipient_idx ON public.creator_activity (recipient_id, created_at DESC);

ALTER TABLE public.creator_activity ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "read own activity" ON public.creator_activity;
CREATE POLICY "read own activity" ON public.creator_activity FOR SELECT TO authenticated USING (recipient_id = auth.uid());
DROP POLICY IF EXISTS "mark own activity read" ON public.creator_activity;
CREATE POLICY "mark own activity read" ON public.creator_activity FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid()) WITH CHECK (recipient_id = auth.uid());

REVOKE ALL ON public.creator_activity FROM anon, authenticated;
GRANT SELECT ON public.creator_activity TO authenticated;
GRANT UPDATE (read_at) ON public.creator_activity TO authenticated;
GRANT ALL ON public.creator_activity TO service_role;

-- One function for both triggers: the owner hears about it, never about their own actions.
CREATE OR REPLACE FUNCTION public.notify_creator_activity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_project uuid;
  v_actor uuid;
  v_kind text;
BEGIN
  IF TG_TABLE_NAME = 'creation_likes' THEN
    v_project := NEW.project_id; v_actor := NEW.user_id; v_kind := 'like';
  ELSE
    v_project := NEW.source_id; v_actor := NEW.remixer_id; v_kind := 'remix';
  END IF;
  INSERT INTO public.creator_activity (recipient_id, actor_id, kind, project_id, project_name, publish_slug)
  SELECT p.owner_id, v_actor, v_kind, p.id, p.name, p.publish_slug
  FROM public.projects p
  WHERE p.id = v_project AND p.owner_id IS NOT NULL AND p.owner_id <> v_actor
  ON CONFLICT (recipient_id, actor_id, project_id, kind) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_creator_activity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.arcade_comment_guard(), public.arcade_score_guard() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS cravio_notify_like ON public.creation_likes;
CREATE TRIGGER cravio_notify_like AFTER INSERT ON public.creation_likes
  FOR EACH ROW EXECUTE FUNCTION public.notify_creator_activity();
DROP TRIGGER IF EXISTS cravio_notify_remix ON public.creation_remixes;
CREATE TRIGGER cravio_notify_remix AFTER INSERT ON public.creation_remixes
  FOR EACH ROW EXECUTE FUNCTION public.notify_creator_activity();
