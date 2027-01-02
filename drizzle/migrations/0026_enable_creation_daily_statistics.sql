-- Creator analytics: opens, plays and remixes per creation per UTC day. No IP addresses, emails,
-- user ids or other personal identifiers are stored. De-duplication keeps a one-way hash of
-- (creation, event, day, random device id) for two days only, then deletes it.
-- Only the server (service role) writes; creators read their own creations' rows, admins all.
-- Safe to run more than once. Needs 20261228110000_staff_roles_3_4_5.sql (#9) for is_admin.

CREATE TABLE IF NOT EXISTS public.creation_daily_stats (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  day date NOT NULL,
  opens integer NOT NULL DEFAULT 0 CHECK (opens >= 0),
  plays integer NOT NULL DEFAULT 0 CHECK (plays >= 0),
  remixes integer NOT NULL DEFAULT 0 CHECK (remixes >= 0),
  PRIMARY KEY (project_id, day)
);
CREATE INDEX IF NOT EXISTS creation_daily_stats_day_idx ON public.creation_daily_stats (day);

CREATE TABLE IF NOT EXISTS public.creation_event_dedupe (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('open', 'play', 'remix')),
  day date NOT NULL,
  key text NOT NULL CHECK (key ~ '^[0-9a-f]{32}$'),
  PRIMARY KEY (project_id, kind, day, key)
);
CREATE INDEX IF NOT EXISTS creation_event_dedupe_day_idx ON public.creation_event_dedupe (day);

ALTER TABLE public.creation_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creation_event_dedupe ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owners read their creation stats" ON public.creation_daily_stats;
CREATE POLICY "owners read their creation stats" ON public.creation_daily_stats FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = (select auth.uid()))
    OR public.is_admin((select auth.uid()))
  );

REVOKE ALL ON public.creation_daily_stats FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.creation_event_dedupe FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.creation_daily_stats TO authenticated;
GRANT ALL ON public.creation_daily_stats TO service_role;
GRANT ALL ON public.creation_event_dedupe TO service_role;

-- Counts one event: a key seen before today is ignored (returns false). A creation's day stops
-- counting at 1,000,000 events, so a flood can't run the numbers up without limit.
CREATE OR REPLACE FUNCTION public.record_creation_event(p_project uuid, p_kind text, p_key text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  today date := (now() AT TIME ZONE 'utc')::date;
  added integer;
BEGIN
  IF p_kind NOT IN ('open', 'play', 'remix') OR p_key IS NULL OR p_key !~ '^[0-9a-f]{32}$' THEN
    RETURN false;
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.creation_daily_stats s
    WHERE s.project_id = p_project AND s.day = today AND s.opens + s.plays + s.remixes >= 1000000
  ) THEN
    RETURN false;
  END IF;
  INSERT INTO public.creation_event_dedupe (project_id, kind, day, key)
  VALUES (p_project, p_kind, today, p_key)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS added = ROW_COUNT;
  IF added = 0 THEN
    RETURN false;
  END IF;
  INSERT INTO public.creation_daily_stats AS s (project_id, day, opens, plays, remixes)
  VALUES (p_project, today, (p_kind = 'open')::int, (p_kind = 'play')::int, (p_kind = 'remix')::int)
  ON CONFLICT (project_id, day) DO UPDATE SET
    opens = s.opens + (p_kind = 'open')::int,
    plays = s.plays + (p_kind = 'play')::int,
    remixes = s.remixes + (p_kind = 'remix')::int;
  -- Now and then, forget keys older than two days.
  IF random() < 0.01 THEN
    DELETE FROM public.creation_event_dedupe WHERE day < today - 2;
  END IF;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.record_creation_event(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_creation_event(uuid, text, text) TO service_role;
