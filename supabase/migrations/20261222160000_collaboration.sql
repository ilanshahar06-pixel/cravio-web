-- Live collaboration: invite links and the people who joined a creation.
CREATE TABLE IF NOT EXISTS public.collab_invites (
  token text PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS collab_invites_project_idx ON public.collab_invites (project_id);
ALTER TABLE public.collab_invites ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.project_collaborators (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
CREATE INDEX IF NOT EXISTS project_collaborators_user_idx ON public.project_collaborators (user_id);
ALTER TABLE public.project_collaborators ENABLE ROW LEVEL SECURITY;
-- No policies on either table: only the server (service role) reads and writes them.
