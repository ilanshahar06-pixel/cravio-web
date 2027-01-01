// What a file that is not a picture looks like as a small tile: a short type label and a kind
// that picks the icon. Pure, so every screen shows the same label for the same file.

export type FileKind = "image" | "video" | "audio" | "pdf" | "archive" | "sheet" | "code" | "text" | "other";

const BY_EXT: Record<string, FileKind> = {
  pdf: "pdf",
  zip: "archive", rar: "archive", "7z": "archive", tar: "archive", gz: "archive",
  csv: "sheet", tsv: "sheet", xls: "sheet", xlsx: "sheet", ods: "sheet",
  js: "code", jsx: "code", ts: "code", tsx: "code", html: "code", htm: "code", css: "code", json: "code",
  py: "code", java: "code", c: "code", cpp: "code", cs: "code", go: "code", rs: "code", rb: "code", php: "code",
  swift: "code", kt: "code", sql: "code", sh: "code", xml: "code", yml: "code", yaml: "code", svg: "code",
  txt: "text", md: "text", rtf: "text", doc: "text", docx: "text", odt: "text",
  mp4: "video", mov: "video", webm: "video", mkv: "video", avi: "video", m4v: "video",
  mp3: "audio", wav: "audio", ogg: "audio", m4a: "audio", flac: "audio", aac: "audio",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", avif: "image", heic: "image",
};

/** The file's extension in lower case ("" when it has none). */
export function fileExt(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot > 0 && dot < base.length - 1 ? base.slice(dot + 1).toLowerCase() : "";
}

export function fileKind(name: string, mime = ""): FileKind {
  const m = mime.toLowerCase();
  if (m === "image/svg+xml") return "code";
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("audio/")) return "audio";
  if (m === "application/pdf") return "pdf";
  if (m.includes("zip") || m.includes("compressed")) return "archive";
  return BY_EXT[fileExt(name)] ?? (m.startsWith("text/") ? "text" : "other");
}

/** A short label for the tile: the extension (up to 4 letters), or "FILE". */
export function fileLabel(name: string): string {
  const ext = fileExt(name);
  return ext && /^[a-z0-9]+$/.test(ext) ? ext.slice(0, 4).toUpperCase() : "FILE";
}
