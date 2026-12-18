-- Hall of Fame: weekly plays and likes, the crowned Top 5 of each week (Sunday 00:00 UTC).

-- One play per viewer per week, so refreshing a page never inflates the count.
CREATE TABLE IF NOT EXISTS public.creation_plays (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  actor text NOT NULL,
  week_start date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, actor, week_start)
);
CREATE INDEX IF NOT EXISTS creation_plays_week_idx ON public.creation_plays (week_start, project_id);
ALTER TABLE public.creation_plays ENABLE ROW LEVEL SECURITY;
-- No policies: only the server (service role) reads and writes plays.

CREATE TABLE IF NOT EXISTS public.creation_likes (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
CREATE INDEX IF NOT EXISTS creation_likes_time_idx ON public.creation_likes (created_at, project_id);
ALTER TABLE public.creation_likes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.hall_of_fame (
  week_start date NOT NULL,
  rank int NOT NULL CHECK (rank BETWEEN 1 AND 5),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  velocity int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (week_start, rank)
);
CREATE INDEX IF NOT EXISTS hall_of_fame_owner_idx ON public.hall_of_fame (owner_id);
CREATE INDEX IF NOT EXISTS hall_of_fame_project_idx ON public.hall_of_fame (project_id);
ALTER TABLE public.hall_of_fame ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "hall of fame is public" ON public.hall_of_fame;
CREATE POLICY "hall of fame is public" ON public.hall_of_fame FOR SELECT USING (true);

-- New plays and new likes per creation for one week.
CREATE OR REPLACE FUNCTION public.weekly_velocity(week date)
RETURNS TABLE (project_id uuid, plays bigint, likes bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH p AS (
    SELECT cp.project_id, count(*) AS c FROM public.creation_plays cp WHERE cp.week_start = week GROUP BY cp.project_id
  ), l AS (
    SELECT cl.project_id, count(*) AS c FROM public.creation_likes cl
    WHERE cl.created_at >= (week::timestamp AT TIME ZONE 'UTC')
      AND cl.created_at < ((week + 7)::timestamp AT TIME ZONE 'UTC')
    GROUP BY cl.project_id
  )
  SELECT coalesce(p.project_id, l.project_id), coalesce(p.c, 0), coalesce(l.c, 0)
  FROM p FULL OUTER JOIN l ON p.project_id = l.project_id;
$$;
REVOKE EXECUTE ON FUNCTION public.weekly_velocity(date) FROM PUBLIC, anon, authenticated;
