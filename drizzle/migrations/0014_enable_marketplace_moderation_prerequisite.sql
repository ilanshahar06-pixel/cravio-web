-- Verified Creator Marketplace: listings at full price (no discounts or coupons) and the
-- entitlements a purchase or free claim grants. The app works before this runs (empty market).

CREATE TABLE IF NOT EXISTS public.marketplace_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 80),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1200),
  category text NOT NULL CHECK (category IN ('template', 'kit', 'game', 'app')),
  price_cents integer NOT NULL DEFAULT 0 CHECK (price_cents >= 0 AND price_cents <= 50000),
  currency text NOT NULL DEFAULT 'usd' CHECK (currency = 'usd'),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  cover_url text CHECK (cover_url IS NULL OR cover_url ~ '^https://'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS marketplace_listings_status_idx ON public.marketplace_listings (status, category, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_listings_seller_idx ON public.marketplace_listings (seller_id);
-- One listing per creation.
CREATE UNIQUE INDEX IF NOT EXISTS marketplace_listings_project_uniq ON public.marketplace_listings (project_id) WHERE project_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.marketplace_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  price_paid_cents integer NOT NULL DEFAULT 0 CHECK (price_paid_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, buyer_id)
);
CREATE INDEX IF NOT EXISTS marketplace_entitlements_buyer_idx ON public.marketplace_entitlements (buyer_id);

-- Paid listings may only be published by verified creators.
CREATE OR REPLACE FUNCTION public.marketplace_listing_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.status = 'published' AND NEW.price_cents > 0 AND NOT EXISTS (
    SELECT 1 FROM public.creator_profiles cp WHERE cp.user_id = NEW.seller_id AND cp.verified
  ) THEN
    RAISE EXCEPTION 'only verified creators can sell paid listings';
  END IF;
  IF NEW.project_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id = NEW.project_id AND p.owner_id = NEW.seller_id
  ) THEN
    RAISE EXCEPTION 'a listing can only use your own creation';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS marketplace_listing_guard ON public.marketplace_listings;
CREATE TRIGGER marketplace_listing_guard BEFORE INSERT OR UPDATE ON public.marketplace_listings
  FOR EACH ROW EXECUTE FUNCTION public.marketplace_listing_guard();

ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_entitlements ENABLE ROW LEVEL SECURITY;

-- Everyone sees published listings; sellers see and manage their own (drafts included).
DROP POLICY IF EXISTS "published listings are public" ON public.marketplace_listings;
CREATE POLICY "published listings are public" ON public.marketplace_listings FOR SELECT TO anon, authenticated USING (status = 'published');
DROP POLICY IF EXISTS "sellers read own listings" ON public.marketplace_listings;
CREATE POLICY "sellers read own listings" ON public.marketplace_listings FOR SELECT TO authenticated USING (seller_id = auth.uid());
DROP POLICY IF EXISTS "sellers create own listings" ON public.marketplace_listings;
CREATE POLICY "sellers create own listings" ON public.marketplace_listings FOR INSERT TO authenticated WITH CHECK (seller_id = auth.uid());
DROP POLICY IF EXISTS "sellers update own listings" ON public.marketplace_listings;
CREATE POLICY "sellers update own listings" ON public.marketplace_listings FOR UPDATE TO authenticated USING (seller_id = auth.uid()) WITH CHECK (seller_id = auth.uid());
DROP POLICY IF EXISTS "sellers delete own listings" ON public.marketplace_listings;
CREATE POLICY "sellers delete own listings" ON public.marketplace_listings FOR DELETE TO authenticated USING (seller_id = auth.uid());

-- Entitlements: buyers see theirs, sellers see those of their listings. Only the server
-- (service role, after checkout or a free claim) writes them.
DROP POLICY IF EXISTS "buyers read own entitlements" ON public.marketplace_entitlements;
CREATE POLICY "buyers read own entitlements" ON public.marketplace_entitlements FOR SELECT TO authenticated USING (buyer_id = auth.uid());
DROP POLICY IF EXISTS "sellers read entitlements of own listings" ON public.marketplace_entitlements;
CREATE POLICY "sellers read entitlements of own listings" ON public.marketplace_entitlements FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.marketplace_listings l WHERE l.id = listing_id AND l.seller_id = auth.uid()));

REVOKE ALL ON public.marketplace_listings, public.marketplace_entitlements FROM anon, authenticated;
GRANT SELECT ON public.marketplace_listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketplace_listings TO authenticated;
GRANT SELECT ON public.marketplace_entitlements TO authenticated;
GRANT ALL ON public.marketplace_listings, public.marketplace_entitlements TO service_role;
REVOKE ALL ON FUNCTION public.marketplace_listing_guard() FROM PUBLIC;
