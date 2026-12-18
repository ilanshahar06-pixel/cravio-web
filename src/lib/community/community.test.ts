import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  SUPER_ADMIN_HASHES,
  cleanBio,
  extraHashes,
  isSuperAdminEmail,
  normalizeEmail,
  readPin,
  schemaMissing,
  sha256Hex,
} from "./admin";
import { COMMUNITY_COPY } from "./copy";

describe("super admin", () => {
  test("only listed addresses pass, case and spaces ignored", async () => {
    const h = await sha256Hex("owner@example.com");
    const list = extraHashes(h);
    expect(await isSuperAdminEmail("owner@example.com", list)).toBe(true);
    expect(await isSuperAdminEmail("  Owner@Example.COM ", list)).toBe(true);
    expect(await isSuperAdminEmail("someone@example.com", list)).toBe(false);
    expect(await isSuperAdminEmail("owner@example.com.evil.io", list)).toBe(false);
    expect(await isSuperAdminEmail("someone@example.com")).toBe(false);
    expect(await isSuperAdminEmail(null, list)).toBe(false);
    expect(await isSuperAdminEmail("", list)).toBe(false);
  });

  test("the public code holds hashes, never the addresses", () => {
    const src =
      readFileSync(new URL("./admin.ts", import.meta.url), "utf8") +
      readFileSync(new URL("./community.functions.ts", import.meta.url), "utf8");
    expect(src).not.toMatch(/@gmail\.com/i);
    expect(SUPER_ADMIN_HASHES).toHaveLength(2);
    expect(SUPER_ADMIN_HASHES.every((h) => /^[0-9a-f]{64}$/.test(h))).toBe(true);
  });

  test("extra hashes from the environment are validated", async () => {
    const h = await sha256Hex(normalizeEmail("helper@example.com"));
    expect(extraHashes(` ${h.toUpperCase()}, nope,`)).toEqual([h]);
    expect(await isSuperAdminEmail("helper@example.com", extraHashes(h))).toBe(true);
    expect(extraHashes(undefined)).toEqual([]);
  });
});

describe("showcase and bios", () => {
  test("pin values are read safely", () => {
    expect(readPin({ projectId: "9be8eadf-5139-4bc9-a1d9-3ce497d13236" })).toBe(
      "9be8eadf-5139-4bc9-a1d9-3ce497d13236",
    );
    expect(readPin({ projectId: null })).toBeNull();
    expect(readPin({ projectId: "x'; drop" })).toBeNull();
    expect(readPin(null)).toBeNull();
  });

  test("bios are trimmed and capped", () => {
    expect(cleanBio("  hi\u0007 there \n\n\n\nbye ")).toBe("hi there \n\nbye");
    expect(cleanBio("x".repeat(500))).toHaveLength(280);
  });

  test("missing-schema errors are recognized", () => {
    expect(schemaMissing({ code: "42703", message: "" })).toBe(true);
    expect(
      schemaMissing({
        message: "Could not find the 'bio' column of 'creator_profiles' in the schema cache",
      }),
    ).toBe(true);
    expect(schemaMissing({ message: 'relation "public.arcade_settings" does not exist' })).toBe(
      true,
    );
    expect(schemaMissing({ code: "23505", message: "duplicate key" })).toBe(false);
    expect(schemaMissing(null)).toBe(false);
  });
});

describe("community copy", () => {
  test("all five languages have every string", () => {
    const keys = Object.keys(COMMUNITY_COPY.en).sort();
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) {
      expect(Object.keys(COMMUNITY_COPY[lang]).sort()).toEqual(keys);
      expect(COMMUNITY_COPY[lang].notified(3)).toContain("3");
      expect(COMMUNITY_COPY[lang].launched("Neon")).toContain("Neon");
    }
    expect(COMMUNITY_COPY.he.protectLabel).toBe("נעילת רמיקס");
    expect(COMMUNITY_COPY.he.protectedGame).toBe("משחק מוגן");
    expect(COMMUNITY_COPY.en.protectLabel).toBe("Protect Creation");
  });
});
