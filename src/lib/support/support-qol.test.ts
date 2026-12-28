import { describe, expect, it } from "vitest";
import { CANNED_REPLIES, CANNED_REPLY_IDS, cannedReplies, cannedReply, fillTemplate, insertTemplate } from "./canned-replies";
import { OVERDUE_AFTER, WARN_AFTER, ageLabel, filterQueue, isOverdue, slaOf, sortQueue, sortReports, ticketPriority } from "./sla";
import { ERROR_SUMMARY_MAX, parseSupportSearch, sanitizeErrorSummary, supportHref, supportSearch } from "./prefill";

const LANGS = ["en", "he", "ar", "ru", "es"] as const;

describe("canned replies", () => {
  it("has all six templates in the five core languages, each with {ticketCode}", () => {
    expect(CANNED_REPLY_IDS).toHaveLength(6);
    for (const l of LANGS) {
      for (const id of CANNED_REPLY_IDS) {
        expect(CANNED_REPLIES[l][id].label.length).toBeGreaterThan(3);
        expect(CANNED_REPLIES[l][id].body).toContain("{ticketCode}");
      }
    }
    expect(CANNED_REPLIES.he.login.body).not.toBe(CANNED_REPLIES.en.login.body);
  });
  it("looks templates up by id and language, English for anything else", () => {
    expect(cannedReplies("he").map((r) => r.id)).toEqual([...CANNED_REPLY_IDS]);
    expect(cannedReply("credits", "xx", { ticketCode: "CRV-1001" })).toBe(cannedReply("credits", "en", { ticketCode: "CRV-1001" }));
    expect(cannedReply("nope", "en")).toBeNull();
  });
  it("fills placeholders and never leaves {ticketCode} behind", () => {
    const t = cannedReply("resolved", "en", { ticketCode: "CRV-1042" })!;
    expect(t).toContain("CRV-1042");
    expect(t).not.toMatch(/\{ticketCode\}/);
    expect(cannedReply("resolved", "es")).not.toMatch(/\{ticketCode\}/);
    expect(fillTemplate("Write to {supportEmail}", {})).toBe("Write to supportcravio@gmail.com");
    expect(fillTemplate("Hi {name}, {other}", { name: "Dana" })).toBe("Hi Dana, {other}");
  });
  it("inserts into the reply box without sending or overwriting", () => {
    expect(insertTemplate("", "Hello")).toBe("Hello");
    expect(insertTemplate("Draft  \n", "Hello")).toBe("Draft\n\nHello");
  });
});

describe("SLA", () => {
  const now = Date.parse("2026-12-28T12:00:00Z");
  const ago = (ms: number) => new Date(now - ms).toISOString();
  const t = (o: Partial<{ category: string; status: string; age: number; id: string }>) => ({
    id: o.id ?? "x",
    category: o.category ?? "bug",
    status: o.status ?? "open",
    createdAt: ago(o.age ?? 0),
    updatedAt: ago(o.age ?? 0),
  });

  it("labels ages compactly", () => {
    expect(ageLabel(30 * 60_000)).toBe("30m");
    expect(ageLabel(3 * 3_600_000)).toBe("3h");
    expect(ageLabel(26 * 3_600_000)).toBe("1d");
    expect(ageLabel(50 * 3_600_000)).toBe("2d");
  });
  it("warns at 24h and is overdue at 48h, for open tickets only", () => {
    expect(slaOf(t({ age: WARN_AFTER - 1 }), now).state).toBe("ok");
    expect(slaOf(t({ age: WARN_AFTER }), now).state).toBe("warning");
    expect(slaOf(t({ age: OVERDUE_AFTER - 1 }), now).state).toBe("warning");
    expect(slaOf(t({ age: OVERDUE_AFTER }), now).state).toBe("overdue");
    expect(slaOf(t({ age: 3 * 86_400_000 }), now).ageLabel).toBe("3d");
  });
  it("never alerts for waiting_user, resolved or closed", () => {
    for (const status of ["waiting_user", "resolved", "closed"]) {
      expect(slaOf(t({ status, age: 10 * 86_400_000 }), now).state).toBe("none");
      expect(isOverdue(t({ status, age: 10 * 86_400_000 }), now)).toBe(false);
    }
  });
  it("sorts content reports first, then the oldest waiting, then the rest", () => {
    const list = [
      t({ id: "new", age: 3_600_000 }),
      t({ id: "waitingUser", status: "waiting_user", age: 9 * 86_400_000 }),
      t({ id: "old", age: 3 * 86_400_000 }),
      t({ id: "report", category: "content_report", age: 60_000 }),
      t({ id: "mid", age: 30 * 3_600_000 }),
    ];
    expect(sortQueue(list, now).map((x) => x.id)).toEqual(["report", "old", "mid", "new", "waitingUser"]);
    expect(ticketPriority({ category: "content_report" })).toBe("high");
    expect(ticketPriority({ category: "billing" })).toBe("normal");
  });
  it("filters All / Overdue / High priority", () => {
    const list = [t({ id: "a", age: 25 * 3_600_000 }), t({ id: "b" }), t({ id: "c", category: "content_report" }), t({ id: "d", status: "closed", age: 9e9 })];
    expect(filterQueue(list, "all", now)).toHaveLength(4);
    expect(filterQueue(list, "overdue", now).map((x) => x.id)).toEqual(["a"]);
    expect(filterQueue(list, "high", now).map((x) => x.id)).toEqual(["c"]);
  });
  it("puts active content reports on top, oldest first", () => {
    const r = sortReports([
      { id: 1, status: "resolved", createdAt: ago(1000) },
      { id: 2, status: "open", createdAt: ago(10) },
      { id: 3, status: "reviewing", createdAt: ago(5000) },
    ]);
    expect(r.map((x) => x.id)).toEqual([3, 2, 1]);
  });
});

describe("support link prefill", () => {
  it("strips tokens, keys, cookies, emails and stack traces from the error summary", () => {
    const raw = "Build failed: token=abc123 Bearer eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.c2lnbmF0dXJlMTIz sk_live_ABCDEF123 for dana@example.com cookie: sid=xyz\n    at build (src/lib/build.ts:42:7)\n    at run (x.js:1:1)";
    const s = sanitizeErrorSummary(raw);
    expect(s).toContain("Build failed");
    expect(s).not.toMatch(/abc123|eyJ|sk_live|dana@|sid=xyz|build\.ts|at run/);
  });
  it("removes HTML and clamps the length", () => {
    expect(sanitizeErrorSummary("<img src=x onerror=alert(1)>Oops <b>bad</b>")).toBe("Oops bad");
    const long = sanitizeErrorSummary("x ".repeat(500));
    expect(long.length).toBeLessThanOrEqual(ERROR_SUMMARY_MAX);
    expect(sanitizeErrorSummary(42)).toBe("");
  });
  it("hides long opaque strings and secret query params", () => {
    expect(sanitizeErrorSummary("fetch https://x.io/a?api_key=SECRET1&ok=1 failed")).not.toContain("SECRET1");
    expect(sanitizeErrorSummary(`id ${"a1".repeat(30)}`)).not.toContain("a1a1a1a1a1");
  });
  it("parses only known categories and real Cravio references", () => {
    const pid = "3f2504e0-4f89-11d3-9a0c-0305e82c3301";
    expect(parseSupportSearch({ category: "bug", projectId: pid.toUpperCase(), error: "Oops" })).toEqual({ category: "bug", creationRef: pid, error: "Oops" });
    expect(parseSupportSearch({ category: "admin", projectId: "1; drop table", ref: "javascript:alert(1)" })).toEqual({});
    expect(parseSupportSearch({ ref: "https://cravio-web.lovable.app/p/my-game" })).toEqual({ creationRef: "/p/my-game" });
    expect(parseSupportSearch({ ref: "https://evil.example/login" })).toEqual({});
    expect(parseSupportSearch({ category: ["billing", "bug"] }).category).toBe("billing");
  });
  it("builds safe support links", () => {
    expect(supportHref({ category: "bug", projectId: "3f2504e0-4f89-11d3-9a0c-0305e82c3301", error: new Error("Boom token=xyz") })).toBe(
      "/support?category=bug&projectId=3f2504e0-4f89-11d3-9a0c-0305e82c3301&error=Boom+%5Bhidden%5D",
    );
    expect(supportSearch({ slug: "neon-run" })).toEqual({ ref: "/p/neon-run" });
    expect(supportSearch({ projectId: "nope", slug: "bad slug!" })).toEqual({});
    expect(supportHref({})).toBe("/support");
  });
});
