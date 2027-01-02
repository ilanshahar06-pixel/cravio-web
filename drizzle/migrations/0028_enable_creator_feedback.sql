-- "Send feedback to creator": signed-in people send an idea, bug or praise about a public creation.
-- Only the creator reads it (plus active moderators and admins); all writes go through the server,
-- which cleans the text, checks for abuse and rate-limits. The database repeats the hard limits.
-- Safe to run more than once. Needs 20261228110000_staff_roles_3_4_5.sql (#9) for has_staff_role.

CREATE TABLE IF NOT EXISTS public.creator_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  creator_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('idea', 'bug', 'praise')),
  message text NOT NULL CHECK (char_length(message) BETWEEN 5 AND 500 AND message !~ '<[a-zA-Z/!]'),
  is_read boolean NOT NULL DEFAULT false,
  -- visible: in the creator's inbox; reported: the creator reported it (hidden, with moderators).
  status text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'reported', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT creator_feedback_not_self CHECK (sender_user_id IS NULL OR sender_user_id <> creator_user_id)
);
CREATE INDEX IF NOT EXISTS creator_feedback_inbox_idx ON public.creator_feedback (creator_user_id, created_at DESC) WHERE status = 'visible';
CREATE INDEX IF NOT EXISTS creator_feedback_rate_idx ON public.creator_feedback (sender_user_id, project_id, created_at DESC);

ALTER TABLE public.creator_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "creators and moderators read feedback" ON public.creator_feedback;
CREATE POLICY "creators and moderators read feedback" ON public.creator_feedback FOR SELECT TO authenticated
  USING (
    (creator_user_id = (select auth.uid()) AND status = 'visible')
    OR public.has_staff_role((select auth.uid()), ARRAY['moderator', 'admin'])
  );

REVOKE ALL ON public.creator_feedback FROM PUBLIC, anon, authenticated;
-- Everything but sender_user_id: the creator never learns who wrote a message.
GRANT SELECT (id, project_id, creator_user_id, kind, message, is_read, status, created_at) ON public.creator_feedback TO authenticated;
GRANT ALL ON public.creator_feedback TO service_role;

-- Hard rate limit: 5 messages per sender per creation per hour, whoever inserts.
CREATE OR REPLACE FUNCTION public.creator_feedback_rate_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.sender_user_id IS NOT NULL AND (
    SELECT count(*) FROM public.creator_feedback f
    WHERE f.sender_user_id = NEW.sender_user_id AND f.project_id = NEW.project_id
      AND f.created_at > now() - interval '1 hour'
  ) >= 5 THEN
    RAISE EXCEPTION 'feedback_rate_limited' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS creator_feedback_rate_limit ON public.creator_feedback;
CREATE TRIGGER creator_feedback_rate_limit BEFORE INSERT ON public.creator_feedback
  FOR EACH ROW EXECUTE FUNCTION public.creator_feedback_rate_limit();
REVOKE ALL ON FUNCTION public.creator_feedback_rate_limit() FROM PUBLIC, anon, authenticated;

-- Reported feedback goes to the moderator queue as a content report.
ALTER TABLE public.content_reports DROP CONSTRAINT IF EXISTS content_reports_target_type_check;
ALTER TABLE public.content_reports ADD CONSTRAINT content_reports_target_type_check
  CHECK (target_type IN ('publish', 'share', 'arcade', 'marketplace', 'feedback'));
-- Only the server files feedback reports (after checking the message is the creator's). People may
-- still report everything else themselves; RESTRICTIVE adds this rule on top of that policy.
DROP POLICY IF EXISTS "feedback reports come from the server" ON public.content_reports;
CREATE POLICY "feedback reports come from the server" ON public.content_reports
  AS RESTRICTIVE FOR INSERT TO anon, authenticated WITH CHECK (target_type <> 'feedback');
