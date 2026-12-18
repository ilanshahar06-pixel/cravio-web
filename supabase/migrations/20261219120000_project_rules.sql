-- Project rules: custom instructions the creator keeps with a creation; added to every build
-- and advisory question for it.
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS custom_rules text;
