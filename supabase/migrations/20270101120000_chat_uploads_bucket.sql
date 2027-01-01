-- Large PDFs for chat and builder requests (over the 4MB limit of an inline attachment).
-- A PRIVATE bucket: each person reads and writes only inside their own folder (<user id>/...),
-- and files are read by the server with a short-lived signed URL. Nothing is public.
-- Safe to run twice. Until it runs, PDFs over 4MB answer with a clear size message.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('chat-uploads', 'chat-uploads', false, 52428800, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "chat_uploads_insert_own" ON storage.objects;
CREATE POLICY "chat_uploads_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'chat-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "chat_uploads_select_own" ON storage.objects;
CREATE POLICY "chat_uploads_select_own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'chat-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "chat_uploads_delete_own" ON storage.objects;
CREATE POLICY "chat_uploads_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'chat-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);
-- No UPDATE policy: an uploaded file is never changed, only replaced by a new one.
