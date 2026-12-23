import { describe, expect, test } from "bun:test";
import { buildTimeline, relativeTime, tickPercent } from "./timeline";
import { DRAFT_TTL_MS, clearDraft, draftKey, readDraft, saveDraft } from "./offline";
import {
  canThumbnail,
  dataUrlToBlob,
  isOwnThumbnailUrl,
  thumbnailColumnMissing,
  thumbnailOf,
  thumbnailPath,
  withSnapshotHook,
} from "./thumbnail";
import { TM_COPY } from "./copy";

function memStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  };
}

describe("timeline", () => {
  const versions = [
    { id: "b", code: "<p>b</p>", at: "2026-12-18T10:00:00Z", prompt: "second" },
    { id: "a", code: "<p>a</p>", at: "2026-12-18T09:00:00Z", favorite: true },
    { id: "bad", at: "x" },
    { id: "empty", code: "", at: "2026-12-18T08:00:00Z" },
  ];
  test("sorts oldest first, drops broken entries, ends at now", () => {
    const t = buildTimeline(versions, "<p>now</p>", 1);
    expect(t.map((p) => p.id)).toEqual(["a", "b", "now"]);
    expect(t[0].favorite).toBe(true);
    expect(t[1].prompt).toBe("second");
    expect(t[2].now).toBe(true);
  });
  test("no current code means no now point; junk input is empty", () => {
    expect(buildTimeline(versions, null).map((p) => p.id)).toEqual(["a", "b"]);
    expect(buildTimeline("nope", "")).toEqual([]);
  });
  test("relative time in each language", () => {
    const now = Date.parse("2026-12-18T12:00:00Z");
    expect(relativeTime(now - 10_000, now, "en", "just now")).toBe("just now");
    expect(relativeTime(now - 5 * 60_000, now, "en", "just now")).toBe("5 minutes ago");
    expect(relativeTime(now - 3 * 3600_000, now, "en", "x")).toBe("3 hours ago");
    expect(relativeTime(now - 86400_000, now, "en", "x")).toBe("yesterday");
    expect(relativeTime(now - 2 * 3600_000, now, "he", "x")).toMatch(/שעתיים|2/);
  });
  test("ticks spread evenly", () => {
    expect(tickPercent(0, 3)).toBe(0);
    expect(tickPercent(1, 3)).toBe(50);
    expect(tickPercent(2, 3)).toBe(100);
    expect(tickPercent(0, 1)).toBe(100);
  });
});

describe("offline drafts", () => {
  test("one key per page, ignoring query and hash", () => {
    expect(draftKey("/build/1?x=2#y")).toBe(draftKey("/build/1"));
    expect(draftKey("/build/1")).not.toBe(draftKey("/build/2"));
  });
  test("save, read, clear", () => {
    const s = memStore();
    saveDraft(s, "/", "build a game", 1000);
    expect(readDraft(s, "/", 2000)).toBe("build a game");
    saveDraft(s, "/", "   ", 3000);
    expect(readDraft(s, "/", 3000)).toBe("");
    saveDraft(s, "/", "again", 1000);
    clearDraft(s, "/");
    expect(s.m.size).toBe(0);
  });
  test("old or broken drafts are dropped", () => {
    const s = memStore();
    saveDraft(s, "/", "old", 0);
    expect(readDraft(s, "/", DRAFT_TTL_MS + 1)).toBe("");
    expect(s.m.size).toBe(0);
    s.setItem(draftKey("/"), "{not json");
    expect(readDraft(s, "/")).toBe("");
  });
  test("no storage is fine", () => {
    expect(() => saveDraft(null, "/", "x")).not.toThrow();
    expect(readDraft(undefined, "/")).toBe("");
  });
});

describe("thumbnails", () => {
  const base = "https://abc.supabase.co/storage/v1/object/public/covers/";
  test("only the owner's own thumbnail file passes", () => {
    expect(thumbnailPath("u1", "p1")).toBe("u1/thumb-p1.jpg");
    expect(isOwnThumbnailUrl(`${base}u1/thumb-p1.jpg?v=9`, "u1", "p1")).toBe(true);
    expect(isOwnThumbnailUrl(`${base}u2/thumb-p1.jpg`, "u1", "p1")).toBe(false);
    expect(isOwnThumbnailUrl(`${base}u1/thumb-p2.jpg`, "u1", "p1")).toBe(false);
    expect(isOwnThumbnailUrl(`https://evil.com/u1/thumb-p1.jpg`, "u1", "p1")).toBe(false);
    expect(
      isOwnThumbnailUrl(
        `http://abc.supabase.co/storage/v1/object/public/covers/u1/thumb-p1.jpg`,
        "u1",
        "p1",
      ),
    ).toBe(false);
  });
  test("thumbnailOf shows https only", () => {
    expect(thumbnailOf(`${base}a.jpg`)).toBe(`${base}a.jpg`);
    expect(thumbnailOf("javascript:alert(1)")).toBeNull();
    expect(thumbnailOf(null)).toBeNull();
  });
  test("snapshot hook goes in the head", () => {
    const out = withSnapshotHook("<html><head><title>x</title></head><body></body></html>");
    expect(out.indexOf("__cravioSnap")).toBeGreaterThan(out.indexOf("<head>"));
    expect(out.indexOf("__cravioSnap")).toBeLessThan(out.indexOf("<title>"));
    expect(withSnapshotHook("<div>x</div>").startsWith("<script>")).toBe(true);
  });
  test("what is worth a picture", () => {
    expect(canThumbnail("<html><body><canvas id=g></canvas></body></html>")).toBe(true);
    expect(canThumbnail("hello")).toBe(false);
    expect(canThumbnail(null)).toBe(false);
  });
  test("data URL to blob and missing column", () => {
    const b = dataUrlToBlob("data:image/jpeg;base64,AAEC");
    expect(b?.size).toBe(3);
    expect(b?.type).toBe("image/jpeg");
    expect(dataUrlToBlob("nope")).toBeNull();
    expect(
      thumbnailColumnMissing({ message: "column projects.thumbnail_url does not exist" }),
    ).toBe(true);
    expect(thumbnailColumnMissing({ message: "other" })).toBe(false);
  });
});

describe("copy", () => {
  test("all five languages have every string, and the Hebrew offline line is exact", () => {
    const keys = Object.keys(TM_COPY.he).sort();
    for (const l of ["en", "ar", "ru", "es"] as const)
      expect(Object.keys(TM_COPY[l]).sort()).toEqual(keys);
    for (const l of Object.values(TM_COPY))
      for (const v of Object.values(l)) expect(v.length).toBeGreaterThan(0);
    expect(TM_COPY.he.offline).toBe("אין חיבור לאינטרנט – הפרומפט שלך שמור בבטחה");
    expect(TM_COPY.he.restore).toBe("חזור לגרסה זו");
    expect(TM_COPY.en.restore).toBe("Restore this version");
  });
});

describe("thumbnails press start first", () => {
  test("the start-the-game hook rides along with the snapshot hook, inside <head>", async () => {
    const { AUTOPLAY_HOOK, withSnapshotHook } = await import("./thumbnail");
    const out = withSnapshotHook("<html><head><title>x</title></head><body><canvas></canvas></body></html>");
    expect(out).toContain(AUTOPLAY_HOOK);
    expect(out.indexOf(AUTOPLAY_HOOK)).toBeLessThan(out.indexOf("<title>"));
    expect(AUTOPLAY_HOOK).toContain("__cravioAutoplay");
  });
});
