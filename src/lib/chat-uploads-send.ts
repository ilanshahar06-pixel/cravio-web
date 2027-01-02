// The browser's side of large PDFs: checks the file, then uploads it into the person's own folder
// in the private bucket. Every failure comes back as a reason (see chat-uploads.ts), never thrown.
import { supabase } from "@/integrations/supabase/client";
import {
  CHAT_UPLOADS_BUCKET,
  MAX_UPLOAD_PDF_BYTES,
  looksLikePdf,
  staleUploads,
  uploadPath,
  uploadProblem,
  type UploadProblem,
} from "./chat-uploads";

type StorageError = { message?: string; statusCode?: string | number } | null;
/** The part of the Supabase client this needs (tests pass a stand-in). */
export type UploadClient = {
  auth: { getSession: () => Promise<{ data: { session: { user: { id: string } } | null } }> };
  storage: {
    from: (bucket: string) => {
      upload: (path: string, file: Blob, opts: { contentType: string; upsert: boolean }) => Promise<{ error: StorageError }>;
      list: (folder: string, opts: { limit: number }) => Promise<{ data: { name: string; created_at?: string | null }[] | null; error: StorageError }>;
      remove: (paths: string[]) => Promise<unknown>;
    };
  };
};

export async function uploadLargePdf(
  file: File,
  client: UploadClient = supabase as unknown as UploadClient,
): Promise<{ ok: true; path: string } | { ok: false; problem: UploadProblem }> {
  if (file.size > MAX_UPLOAD_PDF_BYTES) return { ok: false, problem: "too_big" };
  try {
    if (!looksLikePdf(new Uint8Array(await file.slice(0, 1024).arrayBuffer()))) return { ok: false, problem: "not_pdf" };
    const { data } = await client.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return { ok: false, problem: "sign_in" };
    const bucket = client.storage.from(CHAT_UPLOADS_BUCKET);
    const path = uploadPath(userId);
    const { error } = await bucket.upload(path, file, { contentType: "application/pdf", upsert: false });
    if (error) return { ok: false, problem: uploadProblem(error) };
    void clearOld(bucket, userId);
    return { ok: true, path };
  } catch {
    return { ok: false, problem: "failed" };
  }
}

/** Yesterday's files aren't needed any more. Quiet: a failure here only leaves them for next time. */
async function clearOld(bucket: ReturnType<UploadClient["storage"]["from"]>, userId: string) {
  try {
    const { data } = await bucket.list(userId, { limit: 100 });
    const old = staleUploads(userId, data ?? []);
    if (old.length) await bucket.remove(old);
  } catch {
    /* next time */
  }
}
