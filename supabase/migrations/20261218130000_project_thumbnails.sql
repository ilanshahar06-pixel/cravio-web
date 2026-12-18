-- Auto-thumbnails: a picture taken when a build finishes, shown on creation cards.
-- The pictures live in the "covers" bucket (see 20261216120000_project_covers.sql).
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS thumbnail_url text;
