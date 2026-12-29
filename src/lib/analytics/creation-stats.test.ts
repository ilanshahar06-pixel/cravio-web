import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { schemaMissing } from "@/lib/community/admin";
import {
  STATS_COPY,
  aggregateStats,
  countBy,
  dayRange,
  dedupeKey,
  isCreationEvent,
  isDeviceKey,
  isViewerEvent,
  onceKey,
  takeToken,
  utcDay,
} from "./creation-stats";

describe("event validation", () => {
  it("knows the three events, and only open/play come from browsers", () => {
    expect(["open", "play", "remix"].every(isCreationEvent)).toBe(true);
    expect(isCreationEvent("like")).toBe(false);
    expect(isViewerEvent("remix")).toBe(false);
    expect(isViewerEvent("open")).toBe(true);
  });

  it("accepts random device ids, nothing personal-looking", () => {
    expect(isDeviceKey("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    for (const v of ["dana@example.com", "1.2.3.4", "short", "x".repeat(65), 42]) expect(isDeviceKey(v)).toBe(false);
  });
});

describe("dedupe and rate limit", () => {
  it("one key per creation, event, day and device; hashed, so nothing readable is stored", async () => {
    const k = await dedupeKey("p1", "open", "2026-12-30", "device-abc");
    expect(k).toMatch(/^[0-9a-f]{32}$/);
    expect(await dedupeKey("p1", "open", "2026-12-30", "device-abc")).toBe(k);
    expect(await dedupeKey("p1", "open", "2026-12-31", "device-abc")).not.toBe(k);
    expect(await dedupeKey("p1", "play", "2026-12-30", "device-abc")).not.toBe(k);
    expect(await dedupeKey("p2", "open", "2026-12-30", "device-abc")).not.toBe(k);
    expect(k).not.toContain("device");
  });

  it("the token bucket allows bursts, then refills over time", () => {
    let b = undefined as ReturnType<typeof takeToken>["bucket"] | undefined;
    let ok = 0;
    for (let i = 0; i < 10; i++) {
      const r = takeToken(b, 0, 5, 60);
      b = r.bucket;
      if (r.ok) ok++;
    }
    expect(ok).toBe(5);
    expect(takeToken(b, 500, 5, 60).ok).toBe(false); // half a token after 0.5s
    expect(takeToken(b, 1000, 5, 60).ok).toBe(true); // one token a second at 60/min
    expect(takeToken(b, 10 * 60_000, 5, 60).bucket.tokens).toBe(4); // capped at capacity
  });

  it("a page reports each event once", () => {
    expect(onceKey("p:game", "open")).toBe("p:game#open");
    expect(onceKey("p:game", "open")).not.toBe(onceKey("p:game", "play"));
  });
});

describe("aggregation", () => {
  const days = dayRange(3, new Date("2026-12-30T15:00:00Z"));
  const projects = [
    { id: "a", name: "Alpha", isPublished: true, slug: "alpha" },
    { id: "b", name: "Beta", isPublished: false, slug: null },
  ];

  it("builds UTC day ranges", () => {
    expect(days).toEqual(["2026-12-28", "2026-12-29", "2026-12-30"]);
    expect(utcDay(new Date("2026-12-30T23:59:59Z"))).toBe("2026-12-30");
  });

  it("sums real rows only, zero-fills days, and never invents numbers", () => {
    const rows = [
      { project_id: "a", day: "2026-12-28", opens: 3, plays: 2, remixes: 0 },
      { project_id: "a", day: "2026-12-30", opens: 5, plays: 1, remixes: 1 },
      { project_id: "a", day: "2026-11-01", opens: 99, plays: 99, remixes: 99 }, // outside the range
      { project_id: "zzz", day: "2026-12-30", opens: 50, plays: 0, remixes: 0 }, // not theirs
      { project_id: "b", day: "2026-12-29", opens: -4, plays: null, remixes: 2 }, // bad values count as 0
    ];
    const { creations, totals } = aggregateStats(projects, rows, new Map([["a", 4]]), days);
    expect(creations[0]).toMatchObject({ id: "a", opens: 8, plays: 3, remixes: 1, likes: 4, series: [3, 0, 5] });
    expect(creations[1]).toMatchObject({ id: "b", opens: 0, plays: 0, remixes: 2, likes: 0, series: [0, 0, 0] });
    expect(totals).toEqual({ opens: 8, plays: 3, remixes: 3, likes: 4 });
  });

  it("is all zeros with no rows", () => {
    const { totals, creations } = aggregateStats(projects, [], new Map(), days);
    expect(totals).toEqual({ opens: 0, plays: 0, remixes: 0, likes: 0 });
    expect(creations.every((c) => c.series.every((v) => v === 0))).toBe(true);
  });

  it("counts likes per creation", () => {
    expect([...countBy([{ project_id: "a" }, { project_id: "b" }, { project_id: "a" }])]).toEqual([["a", 2], ["b", 1]]);
  });
});

describe("missing tables", () => {
  it("are recognised so the page shows 'coming soon'", () => {
    expect(schemaMissing({ code: "42P01", message: 'relation "public.creation_daily_stats" does not exist' })).toBe(true);
    expect(schemaMissing({ code: "PGRST205", message: "Could not find the table 'public.creation_daily_stats' in the schema cache" })).toBe(true);
    expect(schemaMissing({ code: "23505", message: "duplicate key" })).toBe(false);
  });

  it("has the same text keys in all five languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(Object.keys(STATS_COPY[l]).sort()).toEqual(Object.keys(STATS_COPY.en).sort());
  });
});

describe("analytics migration", () => {
  const sql = readFileSync(new URL("../../../supabase/migrations/20261230120000_creation_daily_stats.sql", import.meta.url), "utf8");
  it("stores no personal data, reads owner/admin only, writes through the server", () => {
    const code = sql.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
    expect(code).not.toMatch(/\b(ip|inet|email|user_id|viewer_id)\b/i);
    expect(sql).toMatch(/p\.owner_id = \(select auth\.uid\(\)\)/);
    expect(sql).toMatch(/public\.is_admin\(\(select auth\.uid\(\)\)\)/);
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.record_creation_event\(uuid, text, text\) TO service_role/);
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*TO (anon|authenticated)/);
    expect(sql).toMatch(/ON CONFLICT DO NOTHING/);
  });
});
