import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { schemaMissing } from "@/lib/community/admin";
import {
  FEEDBACK_COPY,
  FEEDBACK_KINDS,
  canReadFeedback,
  canSendFeedback,
  feedbackProblem,
  feedbackRateLimited,
  feedbackReportDetails,
  isFeedbackKind,
  stripHtml,
} from "./creator-feedback";

describe("kinds", () => {
  it("accepts idea, bug and praise only", () => {
    expect(FEEDBACK_KINDS).toEqual(["idea", "bug", "praise"]);
    expect(isFeedbackKind("bug")).toBe(true);
    for (const k of ["spam", "", null, "IDEA"]) expect(isFeedbackKind(k)).toBe(false);
  });
});

describe("HTML stripping", () => {
  it("removes tags, scripts, comments and entities", () => {
    expect(stripHtml('<b>Great</b> <script>alert(1)</script>game<!-- x --> &amp; fun<img src=x onerror=alert(1)>')).toBe("Great game fun");
    expect(stripHtml("<style>p{}</style>ok")).toBe("ok");
  });

  it("drops direction tricks and control characters, keeps line breaks tidy", () => {
    expect(stripHtml("a\u202eb\u0007c")).toBe("abc");
    expect(stripHtml("line one   \n\n\n\nline two")).toBe("line one\n\nline two");
  });

  it("keeps Hebrew, Arabic, Russian and Spanish text", () => {
    for (const t of ["משחק מעולה!", "لعبة رائعة", "Отличная игра", "¡Juego genial!"]) expect(stripHtml(t)).toBe(t);
  });
});

describe("validation", () => {
  it("5–500 characters after cleaning", () => {
    expect(feedbackProblem("hey")).toBe("short");
    expect(feedbackProblem("<b></b>   <i>ok</i>")).toBe("short");
    expect(feedbackProblem("x ".repeat(260))).toBe("long");
    expect(feedbackProblem("The jump feels a bit floaty on level 2.")).toBeNull();
  });

  it("rejects abuse in the five core languages", () => {
    for (const t of ["just kill yourself lol", "KYS noob", "תתאבד כבר", "اقتل نفسك", "убей себя", "mátate ya", "fuck you and this game"]) {
      expect(feedbackProblem(t)).toBe("abuse");
    }
    expect(feedbackProblem("This level killed me, so hard!")).toBeNull();
  });

  it("limits links and refuses keyboard mashing", () => {
    expect(feedbackProblem("see https://a.com and https://b.com")).toBe("links");
    expect(feedbackProblem("bug repro here: https://example.com/x")).toBeNull();
    expect(feedbackProblem("aaaaaaaaaaaaaaaaaaaaaaaa")).toBe("repeat");
  });
});

describe("rate limit", () => {
  const now = new Date("2026-12-30T12:00:00Z");
  const at = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
  it("allows 5 per hour per creation, then refuses", () => {
    expect(feedbackRateLimited([at(1), at(5), at(10), at(20)], now)).toBe(false);
    expect(feedbackRateLimited([at(1), at(5), at(10), at(20), at(59)], now)).toBe(true);
    expect(feedbackRateLimited([at(61), at(70), at(80), at(90), at(100), at(1)], now)).toBe(false);
  });
});

describe("who can send and read", () => {
  it("signed-in people other than the creator send", () => {
    expect(canSendFeedback("u2", "u1")).toBe(true);
    expect(canSendFeedback("u1", "u1")).toBe(false);
    expect(canSendFeedback(null, "u1")).toBe(false);
  });

  it("only the creator (or a moderator) reads", () => {
    expect(canReadFeedback("u1", "u1")).toBe(true);
    expect(canReadFeedback("u2", "u1")).toBe(false);
    expect(canReadFeedback(null, "u1")).toBe(false);
    expect(canReadFeedback("mod", "u1", true)).toBe(true);
  });

  it("a report shows moderators the text without the sender", () => {
    const d = feedbackReportDetails("bug", "<b>you suck</b>");
    expect(d).toBe("[creator feedback · bug] you suck");
    expect(feedbackReportDetails("idea", "x".repeat(2000)).length).toBeLessThanOrEqual(1000);
  });
});

describe("missing table, copy and migration", () => {
  it("recognises a missing table so the UI shows 'coming soon'", () => {
    expect(schemaMissing({ code: "PGRST205", message: "Could not find the table 'public.creator_feedback' in the schema cache" })).toBe(true);
  });

  it("has the same text keys in all five languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(Object.keys(FEEDBACK_COPY[l]).sort()).toEqual(Object.keys(FEEDBACK_COPY.en).sort());
      expect(Object.keys(FEEDBACK_COPY[l].errors).sort()).toEqual(Object.keys(FEEDBACK_COPY.en.errors).sort());
    }
    expect(FEEDBACK_COPY.he.button).toBe("שלח משוב ליוצר");
    expect(FEEDBACK_COPY.en.button).toBe("Send feedback to creator");
  });

  it("owner-only reads, server-only writes, hard limits in the database", () => {
    const sql = readFileSync(new URL("../../../supabase/migrations/20261230140000_creator_feedback.sql", import.meta.url), "utf8");
    expect(sql).toMatch(/ALTER TABLE public\.creator_feedback ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/creator_user_id = \(select auth\.uid\(\)\) AND status = 'visible'/);
    expect(sql).toMatch(/has_staff_role\(\(select auth\.uid\(\)\), ARRAY\['moderator', 'admin'\]\)/);
    expect(sql).toMatch(/kind IN \('idea', 'bug', 'praise'\)/);
    expect(sql).toMatch(/char_length\(message\) BETWEEN 5 AND 500/);
    expect(sql).toMatch(/>= 5 THEN\s+RAISE EXCEPTION 'feedback_rate_limited'/);
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*TO (anon|authenticated)/);
    // The creator can't look up who wrote a message, and only the server files feedback reports.
    const grant = sql.match(/GRANT SELECT \(([^)]*)\) ON public\.creator_feedback TO authenticated/);
    expect(grant?.[1]).toContain("message");
    expect(grant?.[1]).not.toContain("sender_user_id");
    expect(sql).toMatch(/AS RESTRICTIVE FOR INSERT TO anon, authenticated WITH CHECK \(target_type <> 'feedback'\)/);
  });
});
