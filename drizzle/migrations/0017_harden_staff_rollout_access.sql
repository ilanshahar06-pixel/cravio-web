ALTER FUNCTION public.projects_moderation_guard() SECURITY INVOKER;
ALTER FUNCTION public.marketplace_moderation_guard() SECURITY INVOKER;

CREATE INDEX IF NOT EXISTS support_tickets_assigned_idx ON public.support_tickets (assigned_to, updated_at DESC);
CREATE INDEX IF NOT EXISTS support_messages_sender_idx ON public.support_messages (sender_id);
CREATE INDEX IF NOT EXISTS challenge_entries_project_idx ON public.challenge_entries (project_id);
CREATE INDEX IF NOT EXISTS challenge_entries_user_idx ON public.challenge_entries (user_id);

DROP POLICY IF EXISTS "Read own tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Support reads tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Billing reads billing tickets" ON public.support_tickets;
CREATE POLICY "Authorized ticket reads" ON public.support_tickets FOR SELECT TO authenticated USING (
  user_id = (select auth.uid()) OR (select public.is_support((select auth.uid())))
  OR (category = 'billing' AND (select public.is_billing((select auth.uid()))))
);
DROP POLICY IF EXISTS "Read own ticket messages" ON public.support_messages;
DROP POLICY IF EXISTS "Support reads ticket messages" ON public.support_messages;
DROP POLICY IF EXISTS "Billing reads billing ticket messages" ON public.support_messages;
CREATE POLICY "Authorized ticket message reads" ON public.support_messages FOR SELECT TO authenticated USING (
  (select public.is_support((select auth.uid()))) OR ticket_id IN (
    SELECT id FROM public.support_tickets WHERE user_id = (select auth.uid())
      OR (category = 'billing' AND (select public.is_billing((select auth.uid()))))
  )
);
DROP POLICY IF EXISTS "published listings are public" ON public.marketplace_listings;
DROP POLICY IF EXISTS "sellers read own listings" ON public.marketplace_listings;
CREATE POLICY "published listings are public" ON public.marketplace_listings FOR SELECT TO anon USING (status = 'published' AND moderation_status = 'approved');
CREATE POLICY "Authorized listing reads" ON public.marketplace_listings FOR SELECT TO authenticated USING (seller_id = (select auth.uid()) OR (status = 'published' AND moderation_status = 'approved'));
DROP POLICY IF EXISTS "buyers read own entitlements" ON public.marketplace_entitlements;
DROP POLICY IF EXISTS "sellers read entitlements of own listings" ON public.marketplace_entitlements;
CREATE POLICY "Authorized entitlement reads" ON public.marketplace_entitlements FOR SELECT TO authenticated USING (buyer_id = (select auth.uid()) OR listing_id IN (SELECT id FROM public.marketplace_listings WHERE seller_id = (select auth.uid())));

-- Preserve policy rules while evaluating caller identity once per statement.
DO $$
DECLARE p record; q text; c text;
BEGIN
  FOR p IN SELECT * FROM pg_policies WHERE schemaname = 'public' AND tablename IN ('content_reports','staff_audit_logs','challenge_entries','challenge_votes','marketplace_listings') LOOP
    q := replace(p.qual, 'auth.uid()', '(select auth.uid())');
    c := replace(p.with_check, 'auth.uid()', '(select auth.uid())');
    IF position('auth.uid()' in coalesce(p.qual, '') || coalesce(p.with_check, '')) > 0
       AND position('SELECT auth.uid()' in coalesce(p.qual, '') || coalesce(p.with_check, '')) = 0 THEN
      EXECUTE format('ALTER POLICY %I ON public.%I %s %s', p.policyname, p.tablename,
        CASE WHEN q IS NULL THEN '' ELSE 'USING (' || q || ')' END,
        CASE WHEN c IS NULL THEN '' ELSE 'WITH CHECK (' || c || ')' END);
    END IF;
  END LOOP;
END $$;
