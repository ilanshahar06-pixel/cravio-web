// The server's side of large PDFs: turns the paths a message carries into short-lived links the AI
// can open. Links are made with the person's own database access, so row-level security applies on
// top of the path check: nobody can have another person's file read for them.
import type { AdvisoryMsg } from "./advisory-chat";
import type { AttachmentInput } from "./attachment-parts";
import { CHAT_UPLOADS_BUCKET, UPLOAD_LINK_SECONDS, isOwnUploadPath, uploadErrorMessage } from "./chat-uploads";

type Signed = { path: string | null; signedUrl: string; error: string | null };
export type SigningClient = {
  storage: {
    from: (bucket: string) => {
      createSignedUrls: (paths: string[], seconds: number) => Promise<{ data: Signed[] | null; error: unknown }>;
      remove: (paths: string[]) => Promise<unknown>;
    };
  };
};

/** Links for the person's own files; a path that isn't theirs, or a deleted file, has none. */
async function linksFor(client: SigningClient, userId: string, paths: string[]): Promise<Map<string, string>> {
  const own = [...new Set(paths)].filter((p) => isOwnUploadPath(p, userId));
  if (!own.length) return new Map();
  const { data, error } = await client.storage.from(CHAT_UPLOADS_BUCKET).createSignedUrls(own, UPLOAD_LINK_SECONDS);
  if (error || !data) return new Map();
  return new Map(data.filter((d) => d.path && d.signedUrl && !d.error).map((d) => [d.path!, d.signedUrl]));
}

/** A build's attachments with links in place of paths. Throws the tagged "gone" error if one is missing. */
export async function linkAttachments(client: SigningClient, userId: string, list: AttachmentInput[] | undefined): Promise<AttachmentInput[] | undefined> {
  const paths = (list ?? []).flatMap((a) => (a.path ? [a.path] : []));
  if (!paths.length) return list;
  const links = await linksFor(client, userId, paths);
  return list!.map((a) => {
    if (!a.path) return a;
    const url = links.get(a.path);
    if (!url) throw new Error(uploadErrorMessage("gone"));
    return { ...a, url };
  });
}

/**
 * An Advisory chat's files with links in place of paths. The latest question must have all of its
 * files; one that earlier messages carried and is gone by now is only named, and the chat goes on.
 */
export async function linkAdvisoryFiles(client: SigningClient, userId: string, messages: AdvisoryMsg[]): Promise<AdvisoryMsg[]> {
  const paths = messages.flatMap((m) => (m.files ?? []).flatMap((f) => (f.path ? [f.path] : [])));
  if (!paths.length) return messages;
  const links = await linksFor(client, userId, paths);
  return messages.map((m, i) => {
    if (!m.files?.some((f) => f.path)) return m;
    return {
      ...m,
      files: m.files.map((f) => {
        if (!f.path) return f;
        const { path, ...rest } = f;
        const url = links.get(path);
        if (!url && i === messages.length - 1) throw new Error(uploadErrorMessage("gone"));
        return url ? { ...rest, url } : rest;
      }),
    };
  });
}

/** After a finished build its PDFs aren't needed any more. Never fails the build. */
export async function removeUploads(client: SigningClient, userId: string, list: ReadonlyArray<{ path?: string }> | undefined): Promise<void> {
  const own = (list ?? []).flatMap((a) => (isOwnUploadPath(a.path, userId) ? [a.path] : []));
  if (!own.length) return;
  try {
    await client.storage.from(CHAT_UPLOADS_BUCKET).remove(own);
  } catch {
    /* the next upload clears it */
  }
}
