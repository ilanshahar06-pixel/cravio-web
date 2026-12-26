-- Published creations must never expose their private fields (Advisory chat, prompt history,
-- versions, rules) to anyone but the owner.
--
-- The "Public can view published" policy let any visitor read EVERY column of a published project
-- straight from the database API. The app no longer needs it: published pages, the Arcade, the
-- marketplace and challenges read fixed, safe columns on the server. So the policy goes, and
-- visitors without an account can't read the table at all.

DROP POLICY IF EXISTS "Public can view published" ON public.projects;
REVOKE SELECT ON public.projects FROM anon;

-- Owners keep full access through "Owner full access"; the server (service role) is unaffected.
-- Check after running:
--   SELECT policyname, roles, cmd FROM pg_policies WHERE tablename = 'projects';
--   -- expected: only "Owner full access" (authenticated, ALL)
