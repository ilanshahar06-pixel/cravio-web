-- Safety review before public publish: every Arcade creation and Marketplace listing gets a
-- moderation status. Only "approved" items can be public; held ("pending_review"), "blocked" and
-- "hidden" items never appear in public Arcade or Marketplace queries. Only the server (service
-- role) changes moderation fields or makes something public. Safe to run more than once.
-- Needs 20261226120000_content_reports.sql (#5) and 20261225091000_creator_marketplace.sql (#2).

-- ---------- Creations ----------
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'approved';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS moderation_note text;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS moderated_at timestamptz;
DO $$ BEGIN
  ALTER TABLE public.projects ADD CONSTRAINT projects_moderation_status_check
    CHECK (moderation_status IN ('approved', 'pending_review', 'blocked', 'hidden'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.projects ADD CONSTRAINT projects_moderation_note_len CHECK (moderation_note IS NULL OR char_length(moderation_note) <= 200);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
-- Public means approved (existing rows are all 'approved', so this holds from the start).
DO $$ BEGIN
  ALTER TABLE public.projects ADD CONSTRAINT projects_public_only_when_approved
    CHECK (is_published = false OR moderation_status = 'approved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS projects_moderation_idx ON public.projects (moderation_status) WHERE moderation_status <> 'approved';

-- Owners edit their creations from the browser, but only the server may publish (after the safety
-- review) or touch moderation fields. Unpublishing stays open to the owner.
CREATE OR REPLACE FUNCTION public.projects_moderation_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.moderation_status := 'approved';
    NEW.moderation_note := NULL;
    NEW.moderated_at := NULL;
    NEW.is_published := false;
    RETURN NEW;
  END IF;
  NEW.moderation_status := OLD.moderation_status;
  NEW.moderation_note := OLD.moderation_note;
  NEW.moderated_at := OLD.moderated_at;
  IF NEW.is_published AND NOT OLD.is_published THEN
    RAISE EXCEPTION 'publish_through_server';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS projects_moderation_guard ON public.projects;
CREATE TRIGGER projects_moderation_guard BEFORE INSERT OR UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.projects_moderation_guard();
REVOKE ALL ON FUNCTION public.projects_moderation_guard() FROM PUBLIC, anon, authenticated;

-- ---------- Marketplace listings ----------
ALTER TABLE public.marketplace_listings ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'approved';
ALTER TABLE public.marketplace_listings ADD COLUMN IF NOT EXISTS moderation_note text;
ALTER TABLE public.marketplace_listings ADD COLUMN IF NOT EXISTS moderated_at timestamptz;
DO $$ BEGIN
  ALTER TABLE public.marketplace_listings ADD CONSTRAINT marketplace_listings_moderation_status_check
    CHECK (moderation_status IN ('approved', 'pending_review', 'blocked', 'hidden'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.marketplace_listings ADD CONSTRAINT marketplace_listings_moderation_note_len CHECK (moderation_note IS NULL OR char_length(moderation_note) <= 200);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.marketplace_listings ADD CONSTRAINT marketplace_listings_public_only_when_approved
    CHECK (status <> 'published' OR moderation_status = 'approved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION public.marketplace_moderation_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  -- From the browser: new listings start as drafts, and only the server lists them (after review).
  IF TG_OP = 'INSERT' THEN
    NEW.moderation_status := 'approved';
    NEW.moderation_note := NULL;
    NEW.moderated_at := NULL;
    NEW.status := 'draft';
    RETURN NEW;
  END IF;
  NEW.moderation_status := OLD.moderation_status;
  NEW.moderation_note := OLD.moderation_note;
  NEW.moderated_at := OLD.moderated_at;
  IF NEW.status = 'published' AND OLD.status <> 'published' THEN
    RAISE EXCEPTION 'publish_through_server';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS marketplace_moderation_guard ON public.marketplace_listings;
CREATE TRIGGER marketplace_moderation_guard BEFORE INSERT OR UPDATE ON public.marketplace_listings
  FOR EACH ROW EXECUTE FUNCTION public.marketplace_moderation_guard();
REVOKE ALL ON FUNCTION public.marketplace_moderation_guard() FROM PUBLIC, anon, authenticated;

-- The public sees approved, published listings only.
DROP POLICY IF EXISTS "published listings are public" ON public.marketplace_listings;
CREATE POLICY "published listings are public" ON public.marketplace_listings FOR SELECT TO anon, authenticated
  USING (status = 'published' AND moderation_status = 'approved');

-- ---------- Automatic safety reports ----------
-- The server files "auto_safety_review" reports for held items; people still can't pick it.
ALTER TABLE public.content_reports DROP CONSTRAINT IF EXISTS content_reports_reason_check;
ALTER TABLE public.content_reports ADD CONSTRAINT content_reports_reason_check
  CHECK (reason IN ('inappropriate', 'copyright', 'scam', 'broken', 'auto_safety_review'));
DROP POLICY IF EXISTS "Anyone can report" ON public.content_reports;
CREATE POLICY "Anyone can report" ON public.content_reports
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'open'
    AND reason <> 'auto_safety_review'
    AND char_length(target_id) BETWEEN 1 AND 200
    AND (details IS NULL OR char_length(details) <= 1000)
    AND (reporter_id IS NULL OR reporter_id = (select auth.uid()))
  );
CREATE INDEX IF NOT EXISTS content_reports_auto_idx ON public.content_reports (created_at DESC)
  WHERE reason = 'auto_safety_review' AND status IN ('open', 'reviewing');

GRANT ALL ON public.projects TO service_role;
GRANT ALL ON public.marketplace_listings TO service_role;
