import { describe, expect, it } from "vitest";
import {
  SUPPORT_COPY,
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  cleanCreationRef,
  cleanReply,
  cleanText,
  isEmail,
  isTicketCode,
  statusAfterReply,
  supportErrorCode,
  validateTicket,
} from "./tickets";

const good = { category: "bug", subject: "Preview is blank", message: "The preview stays white after building.", email: "Person@Example.com", creationRef: "" };

describe("validateTicket", () => {
  it("accepts a good ticket and cleans it", () => {
    const r = validateTicket({ ...good, subject: "  Preview   is blank ", message: "Line one is here\n\n\n\nline two" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.subject).toBe("Preview is blank");
      expect(r.value.message).toBe("Line one is here\n\nline two");
      expect(r.value.email).toBe("person@example.com");
      expect(r.value.creationRef).toBeNull();
    }
  });

  it("enforces subject 3–120 and message 10–2000", () => {
    expect(validateTicket({ ...good, subject: "ab" })).toEqual({ ok: false, problems: ["subject"] });
    expect(validateTicket({ ...good, subject: "x".repeat(121) })).toEqual({ ok: false, problems: ["subject"] });
    expect(validateTicket({ ...good, subject: "abc" }).ok).toBe(true);
    expect(validateTicket({ ...good, subject: "x".repeat(120) }).ok).toBe(true);
    expect(validateTicket({ ...good, message: "too short" })).toEqual({ ok: false, problems: ["message"] });
    expect(validateTicket({ ...good, message: "x".repeat(2001) })).toEqual({ ok: false, problems: ["message"] });
    expect(validateTicket({ ...good, message: "x".repeat(2000) }).ok).toBe(true);
  });

  it("does not count control characters or spaces toward the length", () => {
    expect(validateTicket({ ...good, subject: " \u0000a\u200bb " }).ok).toBe(false);
    expect(validateTicket({ ...good, message: "         x         " }).ok).toBe(false);
  });

  it("reports every problem at once", () => {
    const r = validateTicket({ category: "refund-now", subject: "", message: "", email: "nope", creationRef: "javascript:alert(1)" });
    expect(r).toEqual({ ok: false, problems: ["category", "subject", "message", "creationRef", "email"] });
  });

  it("knows every category and status", () => {
    for (const c of TICKET_CATEGORIES) expect(validateTicket({ ...good, category: c }).ok).toBe(true);
    expect(TICKET_STATUSES).toEqual(["open", "waiting_user", "resolved", "closed"]);
  });

  it("rejects non-string input", () => {
    expect(validateTicket({ category: "bug", subject: 42, message: { a: 1 }, email: null }).ok).toBe(false);
  });
});

describe("cleanCreationRef", () => {
  it("keeps Cravio paths, ids and slugs", () => {
    expect(cleanCreationRef("https://cravio-web.lovable.app/p/neon-runner")).toBe("/p/neon-runner");
    expect(cleanCreationRef("https://example.com/build/abc123/")).toBe("/build/abc123");
    expect(cleanCreationRef("/s/abcDEF_12")).toBe("/s/abcDEF_12");
    expect(cleanCreationRef("3F2504E0-4F89-11D3-9A0C-0305E82C3301")).toBe("3f2504e0-4f89-11d3-9a0c-0305e82c3301");
    expect(cleanCreationRef("my-game")).toBe("my-game");
    expect(cleanCreationRef("   ")).toBeNull();
    expect(cleanCreationRef(undefined)).toBeNull();
  });
  it("refuses other links and scripts", () => {
    expect(cleanCreationRef("javascript:alert(1)")).toBe("invalid");
    expect(cleanCreationRef("https://evil.example/login")).toBe("invalid");
    expect(cleanCreationRef("ftp://x.com/p/abc")).toBe("invalid");
    expect(cleanCreationRef("/p/" + "a".repeat(400))).toBe("invalid");
  });
});

describe("helpers", () => {
  it("checks emails and ticket codes", () => {
    expect(isEmail("a@b.co")).toBe(true);
    expect(isEmail("a@b")).toBe(false);
    expect(isEmail("a b@c.com")).toBe(false);
    expect(isEmail("x".repeat(250) + "@b.co")).toBe(false);
    expect(isTicketCode("CRV-1042")).toBe(true);
    expect(isTicketCode("CRV-")).toBe(false);
    expect(isTicketCode("crv-1042")).toBe(false);
  });

  it("cleans text and replies", () => {
    expect(cleanText("a\r\nb\t\tc")).toBe("a\nb c");
    expect(cleanText("a\nb", false)).toBe("a b");
    expect(cleanReply("  ")).toBeNull();
    expect(cleanReply("x".repeat(2001))).toBeNull();
    expect(cleanReply(" thanks ")).toBe("thanks");
  });

  it("moves the status when someone replies", () => {
    expect(statusAfterReply("user", "waiting_user")).toBe("open");
    expect(statusAfterReply("user", "resolved")).toBe("open");
    expect(statusAfterReply("user", "closed")).toBe("closed_for_user");
    expect(statusAfterReply("staff", "open")).toBe("waiting_user");
    expect(statusAfterReply("staff", "open", "resolved")).toBe("resolved");
    expect(statusAfterReply("staff", "closed")).toBe("closed");
  });

  it("maps server errors to known codes only", () => {
    expect(supportErrorCode("notReady")).toBe("notReady");
    expect(supportErrorCode('relation "support_tickets" does not exist')).toBe("failed");
    expect(supportErrorCode(undefined)).toBe("failed");
  });

  it("has copy in the five core languages", () => {
    for (const l of ["en", "he", "ar", "ru", "es"] as const) {
      expect(SUPPORT_COPY[l].formTitle.length).toBeGreaterThan(2);
      expect(Object.keys(SUPPORT_COPY[l].categories)).toEqual([...TICKET_CATEGORIES]);
      expect(Object.keys(SUPPORT_COPY[l].statuses)).toEqual([...TICKET_STATUSES]);
    }
    expect(SUPPORT_COPY.he.formTitle).not.toBe(SUPPORT_COPY.en.formTitle);
  });
});
