import { describe, expect, it } from "vitest";
import {
  PERMISSIONS,
  REDACTED,
  STAFF_COPY,
  actorFrom,
  can,
  canAssignRole,
  canManageMember,
  isStaff,
  isStaffCode,
  permissionsOf,
  redactText,
  sanitizeAuditDetails,
  type StaffActor,
} from "./permissions";

const owner: StaffActor = { userId: "o", isOwner: true, roles: [], active: false };
const admin: StaffActor = { userId: "a", isOwner: false, roles: ["admin"], active: true };
const support: StaffActor = { userId: "s", isOwner: false, roles: ["support"], active: true };
const moderator: StaffActor = { userId: "m", isOwner: false, roles: ["moderator"], active: true };
const regular: StaffActor = { userId: "u", isOwner: false, roles: [], active: false };

describe("role permission guards", () => {
  it("support handles tickets and the read-only user view only", () => {
    expect(permissionsOf(support)).toEqual(["tickets.view", "tickets.reply", "tickets.status", "user.investigate"]);
    expect(can(support, "reports.view")).toBe(false);
    expect(can(support, "staff.manage")).toBe(false);
    expect(can(support, "audit.view")).toBe(false);
  });

  it("moderators handle the report queue only (no tickets, no user view)", () => {
    expect(permissionsOf(moderator)).toEqual(["reports.view", "reports.manage"]);
    expect(can(moderator, "tickets.view")).toBe(false);
    expect(can(moderator, "user.investigate")).toBe(false);
    expect(can(moderator, "audit.view")).toBe(false);
  });

  it("the owner and active admins can do everything", () => {
    expect(permissionsOf(owner)).toEqual([...PERMISSIONS]);
    expect(permissionsOf(admin)).toEqual([...PERMISSIONS]);
  });

  it("regular users, missing actors and disabled staff can do nothing", () => {
    expect(permissionsOf(regular)).toEqual([]);
    expect(isStaff(regular)).toBe(false);
    expect(can(null, "tickets.view")).toBe(false);
    expect(can(undefined, "tickets.view")).toBe(false);
    expect(permissionsOf({ ...support, active: false })).toEqual([]);
    expect(permissionsOf({ ...admin, active: false })).toEqual([]);
  });

  it("there is no permission to edit users, impersonate, delete accounts or refund", () => {
    for (const p of PERMISSIONS) expect(p).not.toMatch(/edit|impersonat|delete|refund|secret|password/i);
  });

  it("only the owner hands out or manages the admin role", () => {
    expect(canAssignRole(owner, "admin")).toBe(true);
    expect(canAssignRole(admin, "admin")).toBe(false);
    expect(canAssignRole(admin, "support")).toBe(true);
    expect(canAssignRole(support, "support")).toBe(false);
    expect(canManageMember(owner, { userId: "a", role: "admin" })).toBe(true);
    expect(canManageMember(admin, { userId: "a2", role: "admin" })).toBe(false);
    expect(canManageMember(admin, { userId: "s", role: "support" })).toBe(true);
    expect(canManageMember(admin, { userId: "a", role: "support" })).toBe(false); // never yourself
    expect(canManageMember(moderator, { userId: "s", role: "support" })).toBe(false);
  });

  it("builds the actor from database rows, ignoring unknown roles; a disabled profile turns everything off", () => {
    expect(actorFrom("x", false, [{ role: "support" }, { role: "superuser" }, { role: "support" }], { is_active: true })).toEqual({ userId: "x", isOwner: false, roles: ["support"], active: true });
    expect(actorFrom("x", false, [{ role: "admin" }], { is_active: false }).active).toBe(false);
    expect(actorFrom("x", false, [{ role: "admin" }], null).active).toBe(true); // role added by SQL, no profile yet
    expect(actorFrom("x", false, [], null).active).toBe(false);
    expect(can(actorFrom("x", false, [{ role: "admin" }], { is_active: "true" }), "staff.manage")).toBe(false);
  });

  it("checks staff usernames", () => {
    expect(isStaffCode("dana.support")).toBe(true);
    expect(isStaffCode("ab")).toBe(false);
    expect(isStaffCode("Dana")).toBe(false);
    expect(isStaffCode("-dana")).toBe(false);
    expect(isStaffCode("a".repeat(33))).toBe(false);
  });
});

describe("audit log payload sanitization", () => {
  it("drops secret-looking keys at any depth", () => {
    const out = sanitizeAuditDetails({
      password: "hunter2",
      api_key: "abc",
      apiKey: "abc",
      nested: { access_token: "t", Authorization: "Bearer x", cookie: "c", serviceRoleKey: "k", keep: "ok" },
      list: [{ secret: "s", plain: 1 }],
    });
    expect(out.password).toBe(REDACTED);
    expect(out.api_key).toBe(REDACTED);
    expect(out.apiKey).toBe(REDACTED);
    expect(out.nested).toEqual({ access_token: REDACTED, Authorization: REDACTED, cookie: REDACTED, serviceRoleKey: REDACTED, keep: "ok" });
    expect(out.list).toEqual([{ secret: REDACTED, plain: 1 }]);
    expect(JSON.stringify(out)).not.toMatch(/hunter2/);
  });

  it("removes secret-looking values inside ordinary fields and masks emails", () => {
    const out = sanitizeAuditDetails({
      note: "user pasted sk_live_abcdef123456 and Bearer eyJhbGciOi.eyJzdWIiOiIx.c2lnbmF0dXJl and card 4242 4242 4242 4242",
      contact: "dana@example.com",
    });
    expect(out.note).not.toMatch(/sk_live|eyJ|4242 4242/);
    expect(out.note).toContain(REDACTED);
    expect(out.contact).toBe("d***@example.com");
    expect(redactText("ghp_abcdefghijklmnop1234")).toBe(REDACTED);
  });

  it("keeps it small: long strings cut, long lists and deep nesting capped, huge payloads summarized", () => {
    const out = sanitizeAuditDetails({ s: "x".repeat(5000), arr: Array.from({ length: 100 }, (_, i) => i), deep: { a: { b: { c: { d: { e: 1 } } } } } });
    expect((out.s as string).length).toBe(500);
    expect((out.arr as number[]).length).toBe(20);
    expect(JSON.stringify(out.deep)).toContain(REDACTED);
    const big = sanitizeAuditDetails(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`k${i}`, "y".repeat(500)])));
    expect(big.note).toBe("details too large");
  });

  it("returns plain JSON for odd input", () => {
    expect(sanitizeAuditDetails(undefined)).toEqual({});
    expect(sanitizeAuditDetails(null)).toEqual({});
    expect(sanitizeAuditDetails("text")).toEqual({ value: "text" });
    expect(sanitizeAuditDetails({ f: () => 1, n: Number.NaN, b: false })).toEqual({ f: null, n: null, b: false });
  });
});

describe("staff copy", () => {
  it("has the five core languages with every role", () => {
    for (const l of ["en", "he", "ar", "ru", "es"] as const) {
      expect(Object.keys(STAFF_COPY[l].roles)).toEqual(["admin", "moderator", "support"]);
      expect(STAFF_COPY[l].title.length).toBeGreaterThan(2);
    }
  });
});
