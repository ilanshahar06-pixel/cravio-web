-- Creator bios, featured creations and the Arcade's pinned #1 spot.
ALTER TABLE public.creator_profiles ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.arcade_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT 'null'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.arcade_settings ENABLE ROW LEVEL SECURITY;
-- Everyone may read the showcase settings; only the server (service role) writes them.
DROP POLICY IF EXISTS "arcade settings are public" ON public.arcade_settings;
CREATE POLICY "arcade settings are public" ON public.arcade_settings FOR SELECT USING (true);
