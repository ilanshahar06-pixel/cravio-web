-- Large PDFs for chat and builder requests (over the 4MB limit of an inline attachment).
-- A PRIVATE bucket: each person reads and writes only inside their own folder (<user id>/...),
-- and the server hands the AI a signed link that works for minutes. Nothing is public.
-- Files are temporary: the app deletes them after the build that used them, on the person's next
-- upload once they are a day old, and with the account (see chat-uploads.ts).
-- Safe to run twice. Until it runs, larger PDFs answer with a clear "up to 4MB for now" message.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('chat-uploads', 'chat-uploads', false, 52428800, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "chat_uploads_insert_own" ON storage.objects;
CREATE POLICY "chat_uploads_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'chat-uploads'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    -- Exactly <user id>/<random id>.pdf, nothing deeper.
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$'
  );

DROP POLICY IF EXISTS "chat_uploads_select_own" ON storage.objects;
CREATE POLICY "chat_uploads_select_own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'chat-uploads' AND (storage.foldername(name))[1] = (select auth.uid())::text);

DROP POLICY IF EXISTS "chat_uploads_delete_own" ON storage.objects;
CREATE POLICY "chat_uploads_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'chat-uploads' AND (storage.foldername(name))[1] = (select auth.uid())::text);
-- No UPDATE policy: an uploaded file is never changed, only replaced by a new one.
