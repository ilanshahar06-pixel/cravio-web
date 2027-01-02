// Large PDFs reach the model as a link it opens by itself, so the server never holds 50MB in
// memory. Models that can't open links get smaller ones as bytes instead.
import type { ModelMessage } from "ai";
import { looksLikePdf } from "../chat-uploads";

/** Together, what the server will load itself for a model that can't open links. */
export const MAX_INLINE_PDF_BYTES = 15 * 1024 * 1024;
/** Opening and reading a long document takes a while before the first words. */
export const LINKED_PDF_FIRST_WORDS_MS = 60_000;

type Part = { type: string; data?: unknown; mediaType?: unknown; [k: string]: unknown };
const isLinked = (p: Part) => p.type === "file" && p.data instanceof URL && p.mediaType === "application/pdf";

/** Whether any message carries a PDF as a link. */
export const hasLinkedPdf = (messages: ModelMessage[]): boolean =>
  messages.some((m) => Array.isArray(m.content) && (m.content as unknown as Part[]).some(isLinked));

/** The same messages with each linked PDF loaded. Throws when they are too large together, or can't be loaded. */
export async function withInlinePdfs(messages: ModelMessage[], load: typeof fetch = fetch, max = MAX_INLINE_PDF_BYTES): Promise<ModelMessage[]> {
  let left = max;
  const out: ModelMessage[] = [];
  for (const m of messages) {
    if (!Array.isArray(m.content)) {
      out.push(m);
      continue;
    }
    const content: Part[] = [];
    for (const p of m.content as unknown as Part[]) {
      if (!isLinked(p)) {
        content.push(p);
        continue;
      }
      const bytes = await readUpTo(await load(p.data as URL), left);
      left -= bytes.length;
      if (!looksLikePdf(bytes)) throw new Error("linked file is not a PDF");
      content.push({ ...p, data: bytes });
    }
    out.push({ ...m, content } as unknown as ModelMessage);
  }
  return out;
}

/** Reads a response's bytes, stopping as soon as they pass `max`. */
async function readUpTo(res: Response, max: number): Promise<Uint8Array> {
  const tooLarge = () => new Error("linked PDF is too large to inline");
  if (!res.ok || !res.body) throw new Error(`linked PDF did not load (${res.status})`);
  if (Number(res.headers.get("content-length") ?? 0) > max) {
    await res.body.cancel();
    throw tooLarge();
  }
  const reader = res.body.getReader();
  const pieces: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw tooLarge();
    }
    pieces.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const piece of pieces) {
    bytes.set(piece, at);
    at += piece.length;
  }
  return bytes;
}
