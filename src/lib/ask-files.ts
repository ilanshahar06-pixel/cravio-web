// Turns the prompt bar's attachments (data URLs) into the files an Advice question carries.
import { MAX_ADVISORY_FILES, type AdvisoryAttachment } from "./advisory-chat";

type BarAttachment = { name: string; mime: string; dataUrl: string; path?: string; video?: string; parts?: BarAttachment[] };

function base64Of(dataUrl: string): string {
  const i = dataUrl.indexOf(",");
  return i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
}

function textOf(dataUrl: string): string {
  try {
    const bin = atob(base64Of(dataUrl));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return "";
  }
}

export function askFiles(atts: BarAttachment[]): AdvisoryAttachment[] {
  return atts.slice(0, MAX_ADVISORY_FILES).map((a) => (a.parts?.length ? { ...one(a), parts: a.parts.map(one) } : one(a)));
}

function one(a: BarAttachment): AdvisoryAttachment {
    if (a.mime.startsWith("image/"))
      return { name: a.name, kind: "image", mediaType: a.mime, data: base64Of(a.dataUrl), ...(a.video ? { video: a.video } : {}) };
    if (a.mime === "application/pdf")
      return { name: a.name, kind: "pdf", mediaType: a.mime, ...(a.path ? { path: a.path } : { data: base64Of(a.dataUrl) }) };
    return { name: a.name, kind: "text", mediaType: a.mime || "text/plain", text: textOf(a.dataUrl) };
}
