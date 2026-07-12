DROP POLICY IF EXISTS "Public can view shared" ON public.projects;
ALTER TABLE public.projects ALTER COLUMN share_permission SET DEFAULT 'none';