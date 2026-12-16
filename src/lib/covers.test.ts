import { describe, expect, test } from "bun:test";
import {
  COVER_GRADIENT_IDS,
  coverColumnMissing,
  coverFileProblem,
  isCoverValue,
  ownCoverPath,
  parseCover,
} from "./covers";

describe("project covers", () => {
  test("gradients and https images are covers", () => {
    expect(COVER_GRADIENT_IDS).toHaveLength(4);
    for (const id of COVER_GRADIENT_IDS)
      expect(parseCover(`gradient:${id}`)?.kind).toBe("gradient");
    expect(parseCover("https://images.example.com/a.jpg")).toEqual({
      kind: "image",
      url: "https://images.example.com/a.jpg",
    });
  });

  test.each([
    null,
    "",
    "http://example.com/a.jpg",
    "javascript:alert(1)",
    "data:image/png;base64,AAAA",
    'https://e.com/a.jpg" onerror="x',
    "https://e.com/a b.jpg",
    "https://user:pw@e.com/a.jpg",
    "gradient:toString",
    "gradient:nope",
    "https://e.com/" + "a".repeat(2100),
  ])("not a cover: %s", (v) => expect(parseCover(v)).toBeNull());

  test("saving accepts null to remove, and refuses unknown values", () => {
    expect(isCoverValue(null)).toBe(true);
    expect(isCoverValue("gradient:aurora")).toBe(true);
    expect(isCoverValue("gradient:__proto__")).toBe(false);
    expect(isCoverValue("ftp://e.com/a.png")).toBe(false);
  });

  test("files over 2MB or of other types are refused", () => {
    expect(coverFileProblem({ type: "image/png", size: 500_000 })).toBeNull();
    expect(coverFileProblem({ type: "image/webp", size: 2 * 1024 * 1024 + 1 })).toBe("size");
    expect(coverFileProblem({ type: "image/gif", size: 10 })).toBe("type");
    expect(coverFileProblem({ type: "image/svg+xml", size: 10 })).toBe("type");
  });

  test("only the person's own uploaded cover can be removed", () => {
    const url = "https://x.supabase.co/storage/v1/object/public/covers/u1/p-1.jpg";
    expect(ownCoverPath(url, "u1")).toBe("u1/p-1.jpg");
    expect(ownCoverPath(url, "u2")).toBeNull();
    expect(
      ownCoverPath("https://x.supabase.co/storage/v1/object/public/covers/u1/../u2/a.jpg", "u1"),
    ).toBeNull();
    expect(ownCoverPath("gradient:aurora", "u1")).toBeNull();
  });

  test("a missing column is recognised", () => {
    expect(coverColumnMissing({ message: "column projects.cover_url does not exist" })).toBe(true);
    expect(coverColumnMissing(new Error("permission denied"))).toBe(false);
  });
});
