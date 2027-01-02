REVOKE SELECT ON public.content_reports FROM PUBLIC, anon, authenticated;
REVOKE SELECT (reporter_id) ON public.content_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, target_type, target_id, reason, details, status, created_at) ON public.content_reports TO authenticated;
CREATE OR REPLACE FUNCTION public.guard_publication_dates() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF coalesce(auth.role(), '') = 'service_role' OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN RETURN NEW; END IF;
 IF TG_TABLE_NAME = 'projects' THEN
  IF TG_OP = 'INSERT' THEN NEW.created_at := now(); NEW.published_at := NULL;
  ELSE NEW.created_at := OLD.created_at; NEW.published_at := OLD.published_at; END IF;
 ELSE
  IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; END IF;
 END IF;
 RETURN NEW;
END $$;