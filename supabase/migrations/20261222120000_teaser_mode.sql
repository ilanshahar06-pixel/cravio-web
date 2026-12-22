-- Pre-launch teaser mode: a published creation can be a teaser (badge, trailer or 15-second demo,
-- "notify me" sign-ups) until its creator launches it with one click.

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS launch_mode text NOT NULL DEFAULT 'live',
  ADD COLUMN IF NOT EXISTS teaser_media_url text,
  ADD COLUMN IF NOT EXISTS teaser_target_date date;

DO $$ BEGIN
  ALTER TABLE public.projects ADD CONSTRAINT projects_launch_mode_check CHECK (launch_mode IN ('live', 'teaser'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Who is waiting for a teaser to launch. Only the server (service role) reads and writes it.
CREATE TABLE IF NOT EXISTS public.teaser_signups (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
CREATE INDEX IF NOT EXISTS teaser_signups_user_idx ON public.teaser_signups (user_id);
ALTER TABLE public.teaser_signups ENABLE ROW LEVEL SECURITY;
