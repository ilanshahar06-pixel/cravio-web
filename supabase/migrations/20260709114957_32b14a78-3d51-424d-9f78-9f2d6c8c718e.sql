
CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'יצירה חדשה',
  code TEXT NOT NULL DEFAULT '',
  prompts_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  advisory_chat JSONB NOT NULL DEFAULT '[]'::jsonb,
  share_id TEXT NOT NULL DEFAULT encode(gen_random_bytes(9), 'base64'),
  share_permission TEXT NOT NULL DEFAULT 'view' CHECK (share_permission IN ('view','edit','none')),
  publish_slug TEXT UNIQUE,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX projects_share_id_idx ON public.projects(share_id);
CREATE INDEX projects_owner_idx ON public.projects(owner_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT SELECT ON public.projects TO anon;
GRANT ALL ON public.projects TO service_role;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Owner can do everything with their own projects
CREATE POLICY "Owner full access" ON public.projects
  FOR ALL TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Anyone can view a project via its share_id (if permission is not 'none')
CREATE POLICY "Public can view shared" ON public.projects
  FOR SELECT TO anon, authenticated
  USING (share_permission <> 'none');

-- Anyone can view a published project
CREATE POLICY "Public can view published" ON public.projects
  FOR SELECT TO anon, authenticated
  USING (is_published = true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER projects_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
