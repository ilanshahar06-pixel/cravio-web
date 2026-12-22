-- Custom domains: a verified domain opens one published creation.
CREATE TABLE IF NOT EXISTS public.creation_domains (
  domain text PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text NOT NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS creation_domains_project_idx ON public.creation_domains (project_id);
ALTER TABLE public.creation_domains ENABLE ROW LEVEL SECURITY;
-- No policies: only the server (service role) reads and writes domains.
