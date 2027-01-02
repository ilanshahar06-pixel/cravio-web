CREATE OR REPLACE FUNCTION public.has_staff_role(uid uuid, roles text[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
 SELECT uid IS NOT NULL AND (uid = (select auth.uid()) OR coalesce((select auth.role()), '') = 'service_role')
 AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = uid AND u.email_confirmed_at IS NOT NULL)
 AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = uid AND r.role = ANY(roles))
 AND EXISTS (SELECT 1 FROM public.staff_profiles s WHERE s.user_id = uid AND s.is_active AND NOT s.must_change_password);
$$;
REVOKE EXECUTE ON FUNCTION public.has_staff_role(uuid,text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_staff_role(uuid,text[]) TO authenticated, service_role;
REVOKE SELECT ON public.billing_compensation_grants FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, target_user_id, amount, reason, ticket_code, created_at) ON public.billing_compensation_grants TO authenticated;
REVOKE SELECT ON public.arcade_game_scores FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.arcade_game_scores TO service_role;
DROP POLICY IF EXISTS "scores are public" ON public.arcade_game_scores;
CREATE OR REPLACE FUNCTION public.challenge_project_is_public(project uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.projects WHERE id = project AND is_published AND moderation_status = 'approved');
$$;
REVOKE EXECUTE ON FUNCTION public.challenge_project_is_public(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.challenge_project_is_public(uuid) TO anon, authenticated, service_role;
ALTER POLICY "entries are public" ON public.challenge_entries USING ((NOT hidden AND public.challenge_project_is_public(project_id)) OR user_id = (select auth.uid()));
ALTER POLICY "published listings are public" ON public.marketplace_listings USING (status = 'published' AND moderation_status = 'approved' AND (price_cents = 0 OR EXISTS (SELECT 1 FROM public.creator_profiles cp WHERE cp.user_id = seller_id AND cp.verified)));
ALTER POLICY "Authorized listing reads" ON public.marketplace_listings USING (seller_id = (select auth.uid()) OR (status = 'published' AND moderation_status = 'approved' AND (price_cents = 0 OR EXISTS (SELECT 1 FROM public.creator_profiles cp WHERE cp.user_id = seller_id AND cp.verified))));
CREATE OR REPLACE FUNCTION public.challenge_entry_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF TG_OP = 'INSERT' THEN NEW.created_at := now(); END IF;
 IF NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = NEW.project_id AND p.owner_id = NEW.user_id AND p.is_published) THEN RAISE EXCEPTION 'challenge entry must be your own published creation'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.arcade_challenges c WHERE c.id = NEW.challenge_id AND now() < c.ends_at) THEN RAISE EXCEPTION 'challenge has ended'; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.guard_publication_dates() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF coalesce(auth.role(), '') = 'service_role' OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN RETURN NEW; END IF;
 IF TG_TABLE_NAME = 'projects' THEN
  IF TG_OP = 'INSERT' THEN NEW.published_at := NULL; ELSE NEW.published_at := OLD.published_at; END IF;
 ELSE
  IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_project_publication_date BEFORE INSERT OR UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.guard_publication_dates();
CREATE TRIGGER guard_listing_creation_date BEFORE INSERT OR UPDATE ON public.marketplace_listings FOR EACH ROW EXECUTE FUNCTION public.guard_publication_dates();
CREATE TABLE public.mystery_box_claims (user_id uuid PRIMARY KEY, prize_id text NOT NULL, applied text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.mystery_box_claims TO authenticated;
GRANT ALL ON public.mystery_box_claims TO service_role;
ALTER TABLE public.mystery_box_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own mystery claim" ON public.mystery_box_claims FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE OR REPLACE FUNCTION public.claim_mystery_prize(p_user uuid, p_prize text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer; result text := 'saved'; already_paid boolean;
BEGIN
 IF coalesce(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF p_prize NOT IN ('credits5','credits10','credits100','discount10','discount50','proDay') THEN RAISE EXCEPTION 'invalid prize'; END IF;
 IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user AND created_at > now() - interval '7 days' AND NOT coalesce(raw_app_meta_data, '{}'::jsonb) ? 'cravio_mystery') THEN RAISE EXCEPTION 'ineligible'; END IF;
 INSERT INTO public.mystery_box_claims(user_id,prize_id,applied) VALUES(p_user,p_prize,'saved');
 INSERT INTO public.user_credits(user_id) VALUES(p_user) ON CONFLICT(user_id) DO NOTHING;
 SELECT plan <> 'free' AND (pro_until IS NULL OR pro_until > now()) INTO already_paid FROM public.user_credits WHERE user_id = p_user FOR UPDATE;
 IF p_prize IN ('credits5','credits10','credits100') THEN
  n := CASE p_prize WHEN 'credits5' THEN 5 WHEN 'credits10' THEN 10 ELSE 100 END;
  UPDATE public.user_credits SET bonus_credits = bonus_credits + n WHERE user_id = p_user; result := 'bonus';
 ELSIF p_prize = 'proDay' THEN
  IF already_paid THEN result := 'already-pro'; ELSE UPDATE public.user_credits SET plan = 'creator', pro_until = now() + interval '1 day' WHERE user_id = p_user; result := 'pro'; END IF;
 END IF;
 UPDATE public.mystery_box_claims SET applied = result WHERE user_id = p_user;
 RETURN result;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_mystery_prize(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_mystery_prize(uuid,text) TO service_role;