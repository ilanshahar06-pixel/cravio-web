// Saving a picture made in the browser (a data URL) as a file: a temporary <a download> link that
// is clicked and removed. No upload, no new tab. Browser-only at call time; safe to import anywhere.
import { slugify } from "@/lib/publish-rules";

type DocLike = Pick<Document, "createElement"> & { body: Pick<HTMLElement, "appendChild" | "removeChild"> };

/** Starts a download of `dataUrl` as `filename`. Returns false when there is no document. */
export function downloadDataUrl(dataUrl: string, filename: string, doc: DocLike | undefined = typeof document === "undefined" ? undefined : document): boolean {
  if (!doc || !dataUrl) return false;
  const a = doc.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  doc.body.appendChild(a);
  try {
    a.click();
  } finally {
    doc.body.removeChild(a);
  }
  return true;
}

/** "cravio-<slug>-annotated.jpg": the publish slug, else the name in latin letters, else "preview". */
export function annotatedFileName(slug: string | null | undefined, name?: string | null): string {
  const s = slugify(slug ?? "") || slugify(name ?? "") || "preview";
  return `cravio-${s}-annotated.jpg`;
}
