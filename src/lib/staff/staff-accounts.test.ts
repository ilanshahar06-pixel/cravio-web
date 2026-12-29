import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  displayableEmail,
  generateTempPassword,
  internalStaffAlias,
  isInternalStaffAlias,
  isStaffUsername,
  normalizeStaffUsername,
  staffCreateAuditDetails,
  staffLoginLocked,
  staffPasswordProblem,
  staffUsernameProblem,
} from "./staff-accounts";
import { actorFrom, can, permissionsOf, sanitizeAuditDetails, AUDIT_ACTIONS, STAFF_ROLES } from "./permissions";
import { OPS_COPY } from "./ops-copy";

describe("staff usernames", () => {
  it("normalizes to lower case without @ or spaces", () => {
    expect(normalizeStaffUsername("  @Dana.K ")).toBe("dana.k");
    expect(normalizeStaffUsername("ＤＡＮＡ")).toBe("dana"); // full-width letters (NFKC)
    expect(normalizeStaffUsername(null)).toBe("");
  });

  it("accepts 3–32 safe characters and refuses the rest", () => {
    for (const u of ["dana", "dana.k", "support_2", "a-b-c"]) expect(isStaffUsername(u)).toBe(true);
    for (const u of ["da", "x".repeat(33), "-dana", "dana.", "da..na", "dana k", "דנה", "Dana"]) expect(staffUsernameProblem(u)).toBe("format");
  });

  it("reserves names that look official", () => {
    for (const u of ["admin", "owner", "cravio", "support", "staff", "cravio-team", "admin.dana"]) expect(staffUsernameProblem(u)).toBe("reserved");
    expect(staffUsernameProblem("dana-admin")).toBeNull();
  });
});

describe("passwords", () => {
  it("one-time passwords are strong, readable and different every time", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const p = generateTempPassword();
      expect(p).toHaveLength(16);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[2-9]/);
      expect(p).toMatch(/[-_.!@#]/);
      expect(p).not.toMatch(/[01OIl]/);
      expect(staffPasswordProblem(p)).toBeNull();
      seen.add(p);
    }
    expect(seen.size).toBe(300);
  });

  it("checks the password people choose", () => {
    expect(staffPasswordProblem("short1")).toBe("short");
    expect(staffPasswordProblem("a".repeat(73) + "1")).toBe("long");
    expect(staffPasswordProblem("onlyletterslong")).toBe("weak");
    expect(staffPasswordProblem("123456789012")).toBe("weak");
    expect(staffPasswordProblem("aaaaaa111111")).toBe("weak");
    expect(staffPasswordProblem("dana.k-2026-xyz", "dana.k")).toBe("username");
    expect(staffPasswordProblem("Blue-river-7-moon")).toBeNull();
  });
});

describe("internal sign-in address", () => {
  it("is random, non-routable and recognised", () => {
    const a = internalStaffAlias();
    expect(a).toMatch(/^staff-[0-9a-f]{24}@staff\.cravio\.invalid$/);
    expect(internalStaffAlias()).not.toBe(a);
    expect(isInternalStaffAlias(a)).toBe(true);
    expect(isInternalStaffAlias("staff-123@gmail.com")).toBe(false);
  });

  it("is never shown on screen", () => {
    expect(displayableEmail(internalStaffAlias())).toBe("");
    expect(displayableEmail("dana@example.com")).toBe("dana@example.com");
    expect(displayableEmail(null)).toBe("");
  });
});

describe("sign-in throttling", () => {
  const now = new Date("2026-12-30T12:00:00Z");
  it("locks after 8 failures within 15 minutes, then lets go", () => {
    expect(staffLoginLocked(7, "2026-12-30T11:50:00Z", now)).toBe(false);
    expect(staffLoginLocked(8, "2026-12-30T11:50:00Z", now)).toBe(true);
    expect(staffLoginLocked(20, "2026-12-30T11:40:00Z", now)).toBe(false);
    expect(staffLoginLocked(20, null, now)).toBe(false);
  });
});

describe("role guard", () => {
  const roles = [{ role: "moderator" }];
  it("gives nothing to a disabled account, whatever its roles", () => {
    for (const role of STAFF_ROLES) {
      const a = actorFrom("u", false, [{ role }], { is_active: false });
      expect(permissionsOf(a)).toEqual([]);
      expect(a.disabled).toBe(true);
    }
  });

  it("gives nothing until a one-time password is replaced", () => {
    const a = actorFrom("u", false, roles, { is_active: true, must_change_password: true });
    expect(a.mustChangePassword).toBe(true);
    expect(can(a, "reports.view")).toBe(false);
    const b = actorFrom("u", false, roles, { is_active: true, must_change_password: false });
    expect(can(b, "reports.view")).toBe(true);
    expect(can(b, "staff.manage")).toBe(false);
  });

  it("still needs a role row and an active profile", () => {
    expect(permissionsOf(actorFrom("u", false, [], { is_active: true }))).toEqual([]);
    expect(permissionsOf(actorFrom("u", false, roles, null))).toEqual([]);
  });
});

describe("audit entries", () => {
  it("staff.create and staff.disable are recognised actions", () => {
    expect(AUDIT_ACTIONS).toContain("staff.create");
    expect(AUDIT_ACTIONS).toContain("staff.disable");
  });

  it("staff.create for a username account never records a password or the internal address", () => {
    const d = sanitizeAuditDetails(staffCreateAuditDetails({ username: "dana.k", staffCode: "dana", role: "support", method: "username" }));
    expect(d).toEqual({ method: "username", username: "dana.k", code: "dana", role: "support", invited: false, firstSignInChange: true });
    expect(JSON.stringify(d)).not.toMatch(/invalid|@/);
    // Anything password-like that slips in is redacted.
    expect(sanitizeAuditDetails({ tempPassword: "Abc-123-xyz" })).toEqual({ tempPassword: "[redacted]" });
  });

  it("staff.create for an email account records no username", () => {
    expect(staffCreateAuditDetails({ username: "x", staffCode: "dana", role: "billing", method: "email", invited: true })).toMatchObject({ method: "email", username: null, invited: true });
  });
});

describe("copy and migration", () => {
  it("has the same account text keys in all five languages", () => {
    const keys = (o: object) => JSON.stringify(Object.keys(o).sort());
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(keys(OPS_COPY[l].accounts)).toBe(keys(OPS_COPY.en.accounts));
      expect(keys(OPS_COPY[l].accounts.errors)).toBe(keys(OPS_COPY.en.accounts.errors));
    }
  });

  it("adds the columns with checks, and keeps writes on the server", () => {
    const sql = readFileSync(new URL("../../../supabase/migrations/20261230110000_staff_usernames.sql", import.meta.url), "utf8");
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS username text/);
    expect(sql).toMatch(/must_change_password boolean NOT NULL DEFAULT false/);
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS disabled_at timestamptz/);
    expect(sql).toMatch(/username = lower\(username\)/);
    expect(sql).toMatch(/CREATE UNIQUE INDEX IF NOT EXISTS staff_profiles_username_uniq/);
    expect(sql).toMatch(/s\.is_active AND NOT s\.must_change_password/);
    expect(sql).toMatch(/ALTER TABLE public\.staff_login_attempts ENABLE ROW LEVEL SECURITY/);
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*TO (anon|authenticated)/);
  });
});
