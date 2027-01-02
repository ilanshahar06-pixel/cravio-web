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