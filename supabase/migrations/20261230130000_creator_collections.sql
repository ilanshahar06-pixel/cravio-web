-- Creator Collections & Weekly Featured Picks.
-- Creators group their own published creations into collections shown on their profile; active
-- community managers, admins and the owner mark public collections as featured (through the
-- server, which also writes staff_audit_logs). Safe to run more than once.
-- Needs 20261228110000_staff_roles_3_4_5.sql (#9) for has_staff_role.

CREATE TABLE IF NOT EXISTS public.creator_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 60),
  description text CHECK (description IS NULL OR char_length(description) <= 280),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]([a-z0-9-]{0,46}[a-z0-9])?$'),
  is_public boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN -1000 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, slug),
  -- Only public collections can be featured.
  CONSTRAINT creator_collections_featured_public CHECK (is_featured = false OR is_public = true)
);
CREATE INDEX IF NOT EXISTS creator_collections_owner_idx ON public.creator_collections (owner_id, sort_order);
CREATE INDEX IF NOT EXISTS creator_collections_featured_idx ON public.creator_collections (sort_order) WHERE is_featured;

CREATE TABLE IF NOT EXISTS public.creator_collection_items (
  collection_id uuid NOT NULL REFERENCES public.creator_collections(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0 CHECK (position BETWEEN 0 AND 999),
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, project_id)
);
CREATE INDEX IF NOT EXISTS creator_collection_items_project_idx ON public.creator_collection_items (project_id);

ALTER TABLE public.creator_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_collection_items ENABLE ROW LEVEL SECURITY;

-- Collections: anyone reads public ones; owners read and write their own.
DROP POLICY IF EXISTS "public collections are readable" ON public.creator_collections;
CREATE POLICY "public collections are readable" ON public.creator_collections FOR SELECT TO anon, authenticated
  USING (is_public OR owner_id = (select auth.uid()));
DROP POLICY IF EXISTS "owners insert collections" ON public.creator_collections;
CREATE POLICY "owners insert collections" ON public.creator_collections FOR INSERT TO authenticated
  WITH CHECK (owner_id = (select auth.uid()));
DROP POLICY IF EXISTS "owners update collections" ON public.creator_collections;
CREATE POLICY "owners update collections" ON public.creator_collections FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
DROP POLICY IF EXISTS "owners delete collections" ON public.creator_collections;
CREATE POLICY "owners delete collections" ON public.creator_collections FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()));

-- Items: public read only for public collections and published creations; owners see all of theirs.
DROP POLICY IF EXISTS "collection items are readable" ON public.creator_collection_items;
CREATE POLICY "collection items are readable" ON public.creator_collection_items FOR SELECT TO anon, authenticated
  USING (
    EXISTS (SELECT 1 FROM public.creator_collections c WHERE c.id = collection_id AND c.owner_id = (select auth.uid()))
    OR (
      EXISTS (SELECT 1 FROM public.creator_collections c WHERE c.id = collection_id AND c.is_public)
      AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.is_published)
    )
  );
-- Owners add only their own creations to their own collections.
DROP POLICY IF EXISTS "owners write collection items" ON public.creator_collection_items;
CREATE POLICY "owners write collection items" ON public.creator_collection_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.creator_collections c WHERE c.id = collection_id AND c.owner_id = (select auth.uid())))
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.creator_collections c WHERE c.id = collection_id AND c.owner_id = (select auth.uid()))
    AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = (select auth.uid()))
  );

-- Only the server (after checking an active community manager, admin or the owner) changes
-- is_featured or sort_order of a featured collection; creators' own writes keep them as they were.
CREATE OR REPLACE FUNCTION public.creator_collections_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_featured := false;
  ELSE
    NEW.is_featured := OLD.is_featured AND NEW.is_public;
    NEW.owner_id := OLD.owner_id;
    NEW.created_at := OLD.created_at;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS creator_collections_guard ON public.creator_collections;
CREATE TRIGGER creator_collections_guard BEFORE INSERT OR UPDATE ON public.creator_collections
  FOR EACH ROW EXECUTE FUNCTION public.creator_collections_guard();
REVOKE ALL ON FUNCTION public.creator_collections_guard() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON public.creator_collections FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.creator_collection_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.creator_collections TO anon, authenticated;
GRANT SELECT ON public.creator_collection_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.creator_collections TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.creator_collection_items TO authenticated;
GRANT ALL ON public.creator_collections TO service_role;
GRANT ALL ON public.creator_collection_items TO service_role;
