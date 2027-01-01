import { describe, expect, test } from "bun:test";
import "@/lib/i18n-phrases/full/all";
import { annotatedFileName, downloadDataUrl } from "./download";

function fakeDoc() {
  const log: string[] = [];
  const children = new Set<unknown>();
  const a: Record<string, unknown> & { style: Record<string, string> } = { style: {}, click: () => log.push(`click:${a.download}:${String(a.href).slice(0, 15)}:${children.has(a)}`) };
  const doc = {
    createElement: (tag: string) => (log.push(`create:${tag}`), a),
    body: { appendChild: (n: unknown) => (children.add(n), n), removeChild: (n: unknown) => (children.delete(n), n) },
  };
  return { doc: doc as never, log, children };
}

describe("downloadDataUrl", () => {
  test("clicks a temporary download link and removes it", () => {
    const { doc, log, children } = fakeDoc();
    expect(downloadDataUrl("data:image/jpeg;base64,AAAA", "cravio-annotated.jpg", doc)).toBe(true);
    expect(log).toEqual(["create:a", "click:cravio-annotated.jpg:data:image/jpeg:true"]);
    expect(children.size).toBe(0);
  });
  test("does nothing without a document or an image", () => {
    expect(downloadDataUrl("data:image/jpeg;base64,AAAA", "x.jpg", undefined)).toBe(false);
    const { doc, log } = fakeDoc();
    expect(downloadDataUrl("", "x.jpg", doc)).toBe(false);
    expect(log).toEqual([]);
  });
});

describe("annotatedFileName", () => {
  test("publish slug, then a latin name, then preview", () => {
    expect(annotatedFileName("neon-run")).toBe("cravio-neon-run-annotated.jpg");
    expect(annotatedFileName(null, "Space Race 2")).toBe("cravio-space-race-2-annotated.jpg");
    expect(annotatedFileName(null, "יומן חותמת")).toBe("cravio-preview-annotated.jpg");
    expect(annotatedFileName(undefined, undefined)).toBe("cravio-preview-annotated.jpg");
  });
});

describe("download copy", () => {
  test("the image markup window has a Download label in every core language", async () => {
    const { markupCopy } = await import("@/lib/markup/copy");
    const seen = new Set<string>();
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const d = markupCopy(l).download;
      expect(d.length).toBeGreaterThan(2);
      seen.add(d);
    }
    expect(seen.size).toBe(5);
    expect(markupCopy("fr" as never).download).toBe("Télécharger");
  });
});
