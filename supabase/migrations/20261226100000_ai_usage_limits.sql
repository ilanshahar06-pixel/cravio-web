-- Daily usage counts for the free AI features (Advisory chat, Cravio Live, speech), shared by every
-- server so one account can't run up unlimited costs. Only the server (service role) reads or
-- writes them; the app works before this runs (a per-server limit applies until then).

CREATE TABLE IF NOT EXISTS public.ai_usage_daily (
  user_id uuid NOT NULL,
  day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('advisory', 'live', 'speech', 'transcribe')),
  count integer NOT NULL DEFAULT 0 CHECK (count >= 0),
  PRIMARY KEY (user_id, day, kind)
);

ALTER TABLE public.ai_usage_daily ENABLE ROW LEVEL SECURITY;
-- No policies: browsers (anon / authenticated) can't see or change anything here.
REVOKE ALL ON public.ai_usage_daily FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_usage_daily TO service_role;

-- Adds one request and returns the day's count, atomically (one statement, row-locked upsert).
CREATE OR REPLACE FUNCTION public.bump_ai_usage(p_user uuid, p_kind text)
RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.ai_usage_daily AS u (user_id, day, kind, count)
  VALUES (p_user, (now() AT TIME ZONE 'utc')::date, p_kind, 1)
  ON CONFLICT (user_id, day, kind) DO UPDATE SET count = u.count + 1
  RETURNING u.count;
$$;
REVOKE ALL ON FUNCTION public.bump_ai_usage(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_ai_usage(uuid, text) TO service_role;

-- Old days are only clutter: keep a week.
CREATE INDEX IF NOT EXISTS ai_usage_daily_day_idx ON public.ai_usage_daily (day);
