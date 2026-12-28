import { describe, expect, it } from "vitest";
import {
  OWNER_ONLY,
  PERMISSIONS,
  REDACTED,
  STAFF_COPY,
  STAFF_ROLES,
  actorFrom,
  can,
  canAssignRole,
  canHandleTicket,
  canManageMember,
  isStaff,
  isStaffCode,
  permissionsOf,
  redactText,
  sanitizeAuditDetails,
  ticketScope,
  type StaffActor,
  type StaffRole,
} from "./permissions";
import { DEFAULT_DAILY_CAP, MAX_GRANT, canSetCap, checkGrant, isValidCap, remainingCap } from "./billing-rules";

const staff = (role: StaffRole, userId: string = role): StaffActor => ({ userId, isOwner: false, roles: [role], active: true, disabled: false });
const owner: StaffActor = { userId: "owner", isOwner: true, roles: [], active: false };
const admin = staff("admin");
const support = staff("support");
const moderator = staff("moderator");
const community = staff("community_manager");
const billing = staff("billing");
const user: StaffActor = { userId: "user", isOwner: false, roles: [], active: false };

describe("permission matrix", () => {
  it("owner: everything, including the owner-only permissions", () => {
    expect(permissionsOf(owner)).toEqual([...PERMISSIONS]);
  });

  it("admin: every queue but none of the owner-only permissions", () => {
    for (const p of PERMISSIONS) expect(can(admin, p)).toBe(!OWNER_ONLY.includes(p));
    expect(can(admin, "billing.caps")).toBe(false);
    expect(can(admin, "summary.view")).toBe(false);
    expect(can(admin, "staff.admins")).toBe(false);
    expect(can(admin, "staff.manage")).toBe(false);
  });

  it("owner-only actions: the owner has them; admin, every other role, disabled staff and users never do", () => {
    const disabledAll = (["admin", "support", "moderator", "community_manager", "billing"] as const).map((r) => ({ ...staff(r), disabled: true }));
    for (const p of ["staff.manage", "summary.view", "billing.caps", "staff.admins"] as const) {
      expect(OWNER_ONLY).toContain(p);
      expect(can(owner, p)).toBe(true);
      for (const a of [admin, support, moderator, community, billing, user, null, ...disabledAll]) expect(can(a, p)).toBe(false);
    }
    // Even someone holding every role at once gets no owner-only action.
    const everything: StaffActor = { userId: "x", isOwner: false, roles: ["admin", "support", "moderator", "community_manager", "billing"], active: true };
    for (const p of OWNER_ONLY) expect(can(everything, p)).toBe(false);
  });

  it("support: tickets and the read-only user view only", () => {
    expect(permissionsOf(support)).toEqual(["tickets.view", "tickets.reply", "tickets.status", "user.investigate"]);
  });

  it("moderator: the report queue only", () => {
    expect(permissionsOf(moderator)).toEqual(["reports.view", "reports.manage"]);
  });

  it("community manager: pin, challenges and verified creators; no billing, tickets or staff", () => {
    expect(permissionsOf(community)).toEqual(["community.showcase", "community.challenges", "community.verify"]);
    for (const p of ["billing.lookup", "billing.grant", "tickets.view", "tickets.billing", "user.investigate", "staff.manage", "audit.view"] as const) expect(can(community, p)).toBe(false);
  });

  it("billing: lookup, grants and billing tickets; no prompts, other tickets, caps or staff", () => {
    expect(permissionsOf(billing)).toEqual(["tickets.billing", "billing.lookup", "billing.grant"]);
    for (const p of ["user.investigate", "tickets.view", "billing.caps", "staff.manage", "community.showcase"] as const) expect(can(billing, p)).toBe(false);
  });

  it("regular users and missing actors: nothing", () => {
    expect(permissionsOf(user)).toEqual([]);
    expect(isStaff(user)).toBe(false);
    expect(can(null, "tickets.view")).toBe(false);
  });

  it("no permission exists to edit or delete audit logs, edit users, impersonate, delete accounts or refund", () => {
    for (const p of PERMISSIONS) expect(p).not.toMatch(/audit\.(edit|delete)|edit|impersonat|delete|refund|secret|password/i);
  });
});

describe("disabled staff", () => {
  it("are denied across all 5 roles, even with the role row still there", () => {
    for (const role of STAFF_ROLES) {
      const a = actorFrom("x", false, [{ role }], { is_active: false });
      expect(a.disabled).toBe(true);
      expect(permissionsOf(a)).toEqual([]);
    }
  });
  it("a role row without a staff profile gives nothing (both are required)", () => {
    expect(permissionsOf(actorFrom("x", false, [{ role: "admin" }], null))).toEqual([]);
  });
  it("an active profile without a role row gives nothing", () => {
    expect(permissionsOf(actorFrom("x", false, [], { is_active: true }))).toEqual([]);
  });
  it("active profile + role works; unknown roles are ignored; only real true counts", () => {
    expect(actorFrom("x", false, [{ role: "support" }, { role: "superuser" }, { role: "support" }], { is_active: true })).toEqual({ userId: "x", isOwner: false, roles: ["support"], active: true, disabled: false });
    expect(can(actorFrom("x", false, [{ role: "admin" }], { is_active: "true" }), "staff.manage")).toBe(false);
  });
  it("the owner is never locked out by a staff profile", () => {
    expect(can(actorFrom("o", true, [], { is_active: false }), "summary.view")).toBe(true);
  });
});

describe("tickets by scope", () => {
  it("support and admin see every ticket; billing sees billing tickets only", () => {
    expect(ticketScope(support)).toBe("all");
    expect(ticketScope(admin)).toBe("all");
    expect(ticketScope(billing)).toBe("billing");
    expect(ticketScope(moderator)).toBeNull();
    expect(ticketScope(community)).toBeNull();
    expect(canHandleTicket(billing, "billing", "reply")).toBe(true);
    expect(canHandleTicket(billing, "bug", "view")).toBe(false);
    expect(canHandleTicket(billing, "account", "reply")).toBe(false);
    expect(canHandleTicket(support, "bug", "status")).toBe(true);
    expect(canHandleTicket(moderator, "content_report", "view")).toBe(false);
  });
});

describe("staff management guardrails", () => {
  it("only the owner hands out roles; admins hand out none", () => {
    expect(canAssignRole(owner, "admin")).toBe(true);
    for (const r of ["admin", "support", "moderator", "community_manager", "billing"] as const) {
      expect(canAssignRole(owner, r)).toBe(true);
      expect(canAssignRole(admin, r)).toBe(false);
    }
    expect(canAssignRole(support, "support")).toBe(false);
    expect(canAssignRole(billing, "billing")).toBe(false);
  });

  it("admins manage nobody: not lower staff, another admin, the owner or themselves", () => {
    expect(canManageMember(admin, { userId: "b", role: "billing" })).toBe(false);
    expect(canManageMember(admin, { userId: "c", role: "community_manager" })).toBe(false);
    expect(canManageMember(admin, { userId: "a2", role: "admin" })).toBe(false);
    expect(canManageMember(admin, { userId: "owner", role: "support", isOwner: true })).toBe(false);
    expect(canManageMember(admin, { userId: "admin", role: "support" })).toBe(false);
  });

  it("the owner manages anyone but cannot suspend the owner account", () => {
    expect(canManageMember(owner, { userId: "a", role: "admin" })).toBe(true);
    expect(canManageMember(owner, { userId: "b", role: "billing" })).toBe(true);
    expect(canManageMember(owner, { userId: "owner", role: "admin", isOwner: true })).toBe(false);
    expect(canManageMember(owner, { userId: "o2", role: "support", isOwner: true })).toBe(false);
  });

  it("lower roles manage nobody", () => {
    for (const a of [support, moderator, community, billing, user]) expect(canManageMember(a, { userId: "z", role: "support" })).toBe(false);
  });

  it("checks staff usernames", () => {
    expect(isStaffCode("dana.support")).toBe(true);
    expect(isStaffCode("ab")).toBe(false);
    expect(isStaffCode("Dana")).toBe(false);
  });
});

describe("compensation credits", () => {
  const base = { targetUserId: "someone", amount: 10, reason: "Build failed twice", usedToday: 0, cap: DEFAULT_DAILY_CAP };
  it("billing may grant up to the daily cap, not beyond", () => {
    expect(checkGrant({ ...base, actor: billing })).toBe("ok");
    expect(checkGrant({ ...base, actor: billing, amount: 50 })).toBe("ok");
    expect(checkGrant({ ...base, actor: billing, amount: 51 })).toBe("cap");
    expect(checkGrant({ ...base, actor: billing, usedToday: 45, amount: 6 })).toBe("cap");
    expect(checkGrant({ ...base, actor: billing, usedToday: 45, amount: 5 })).toBe("ok");
    expect(remainingCap(50, 45)).toBe(5);
    expect(remainingCap(50, 80)).toBe(0);
  });
  it("needs a reason of 5+ characters, a whole positive amount, and never yourself", () => {
    expect(checkGrant({ ...base, actor: billing, reason: " ok  " })).toBe("reason");
    expect(checkGrant({ ...base, actor: billing, amount: 0 })).toBe("amount");
    expect(checkGrant({ ...base, actor: billing, amount: 2.5 })).toBe("amount");
    expect(checkGrant({ ...base, actor: billing, targetUserId: "billing" })).toBe("self");
  });
  it("admins are capped too; the owner is not (but each grant stays at most 500)", () => {
    expect(checkGrant({ ...base, actor: admin, amount: 60 })).toBe("cap");
    expect(checkGrant({ ...base, actor: owner, amount: 400, cap: 0 })).toBe("ok");
    expect(checkGrant({ ...base, actor: owner, amount: MAX_GRANT + 1 })).toBe("amount");
  });
  it("others may not grant at all, and disabled billing staff are denied", () => {
    for (const a of [support, moderator, community, user]) expect(checkGrant({ ...base, actor: a })).toBe("forbidden");
    expect(checkGrant({ ...base, actor: actorFrom("b", false, [{ role: "billing" }], { is_active: false }) })).toBe("forbidden");
  });
  it("only the owner sets caps; billing and admins can't change theirs (or anyone's)", () => {
    expect(canSetCap(owner, "billing")).toBe(true);
    expect(canSetCap(billing, "billing")).toBe(false);
    expect(canSetCap(admin, "admin")).toBe(false);
    expect(canSetCap(admin, "billing")).toBe(false);
    expect(isValidCap(50)).toBe(true);
    expect(isValidCap(-1)).toBe(false);
    expect(isValidCap(1001)).toBe(false);
  });
});

describe("audit log payload sanitization", () => {
  it("drops secret-looking keys at any depth", () => {
    const out = sanitizeAuditDetails({ password: "hunter2", api_key: "abc", nested: { access_token: "t", Authorization: "Bearer x", keep: "ok" }, list: [{ secret: "s", plain: 1 }] });
    expect(out.password).toBe(REDACTED);
    expect(out.api_key).toBe(REDACTED);
    expect(out.nested).toEqual({ access_token: REDACTED, Authorization: REDACTED, keep: "ok" });
    expect(out.list).toEqual([{ secret: REDACTED, plain: 1 }]);
    expect(JSON.stringify(out)).not.toMatch(/hunter2/);
  });
  it("removes secret-looking values and masks emails", () => {
    const out = sanitizeAuditDetails({ note: "sk_live_abcdef123456 and card 4242 4242 4242 4242", contact: "dana@example.com" });
    expect(out.note).not.toMatch(/sk_live|4242 4242/);
    expect(out.contact).toBe("d***@example.com");
    expect(redactText("ghp_abcdefghijklmnop1234")).toBe(REDACTED);
  });
  it("keeps grant details (amount, target, reason, remaining) but never secrets", () => {
    const out = sanitizeAuditDetails({ amount: 10, targetUserId: "u1", reason: "Refund for outage", remainingCap: 40, stripe_secret: "sk_test_123456" });
    expect(out).toEqual({ amount: 10, targetUserId: "u1", reason: "Refund for outage", remainingCap: 40, stripe_secret: REDACTED });
  });
  it("keeps it small and plain", () => {
    const out = sanitizeAuditDetails({ s: "x".repeat(5000), arr: Array.from({ length: 100 }, (_, i) => i) });
    expect((out.s as string).length).toBe(500);
    expect((out.arr as number[]).length).toBe(20);
    expect(sanitizeAuditDetails(undefined)).toEqual({});
    expect(sanitizeAuditDetails("text")).toEqual({ value: "text" });
  });
});

describe("staff copy", () => {
  it("has the five core languages with every role", () => {
    for (const l of ["en", "he", "ar", "ru", "es"] as const) {
      expect(Object.keys(STAFF_COPY[l].roles)).toEqual([...STAFF_ROLES]);
      expect(Object.keys(STAFF_COPY[l].roleHelp)).toEqual([...STAFF_ROLES]);
      expect(STAFF_COPY[l].staffProblems.disabled.length).toBeGreaterThan(10);
    }
  });
});
