ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'arcade';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS tagline text NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS remix_locked boolean NOT NULL DEFAULT false;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS published_at timestamptz;