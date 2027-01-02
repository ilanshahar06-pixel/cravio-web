// How an attached file reaches the AI: pictures and PDFs as files it can see, text and code
// (including a ZIP unpacked on the device) as UTF-8 text within a shared budget. Pure and
// runtime-safe (atob/TextDecoder exist in browsers, Node and edge workers).

/** All attached text together, in characters (about 100k tokens). */
export const MAX_ATTACHED_TEXT_CHARS = 400_000;

export type AttachmentInput = {
  name: string;
  mime: string;
  dataUrl: string;
  parts?: AttachmentInput[];
  /** A large PDF in the private bucket: where it is (from the browser)... */
  path?: string;
  /** ...and the link the server made for it (set only on the server). */
  url?: string;
};
export type AttachmentPart =
  | { type: "image"; image: string }
  | { type: "file"; data: string | URL; mediaType: string; filename: string }
  | { type: "text"; text: string };

/** The base64 payload of a data URL ("" when it has none). */
export const base64Of = (dataUrl: string) => {
  const i = dataUrl.indexOf(",");
  return i >= 0 ? dataUrl.slice(i + 1) : "";
};

/** Decodes base64 as UTF-8 text; null when it isn't text (binary, broken encoding). */
export function decodeBase64Text(b64: string): string | null {
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (bytes.subarray(0, 4096).includes(0)) return null;
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** The parts for a request's attachments, in order, sharing one text budget. */
export function attachmentParts(list: ReadonlyArray<AttachmentInput> | undefined, budget = MAX_ATTACHED_TEXT_CHARS): AttachmentPart[] {
  const parts: AttachmentPart[] = [];
  let left = budget;
  // A video's note comes before its pictures, so the model knows what it is looking at.
  const all = (list ?? []).flatMap((a) => {
    const text = (a.parts ?? []).filter((p) => p.mime.startsWith("text/"));
    return [...text, a, ...(a.parts ?? []).filter((p) => !p.mime.startsWith("text/"))];
  });
  for (const att of all) {
    const mime = att.mime.toLowerCase();
    if (mime.startsWith("image/") && mime !== "image/svg+xml") {
      parts.push({ type: "image", image: att.dataUrl });
      continue;
    }
    if (mime === "application/pdf") {
      parts.push({ type: "file", data: att.url ? new URL(att.url) : base64Of(att.dataUrl), mediaType: "application/pdf", filename: att.name });
      continue;
    }
    const text = decodeBase64Text(base64Of(att.dataUrl));
    if (text === null) {
      parts.push({ type: "text", text: `Attached file: ${att.name} (${att.mime}, not readable as text)` });
      continue;
    }
    const take = Math.max(0, left);
    const body = text.length > take ? `${text.slice(0, take)}\n… (cut: attachments too long)` : text;
    left -= Math.min(text.length, take);
    parts.push({ type: "text", text: `Attached file (${att.name}):\n${body}` });
  }
  return parts;
}
