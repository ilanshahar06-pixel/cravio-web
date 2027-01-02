import { describe, expect, it } from "vitest";
import { isOwner, resolveActor } from "./actor.server";
import { can } from "./permissions";

function mockDb(user: unknown, membership: unknown = null, error: unknown = null) {
  return {
    auth: { admin: { getUserById: async () => ({ data: { user } }) } },
    from: (table: string) => {
      expect(table).toBe("app_owner_accounts");
      return { select: () => ({ eq: (_column: string, id: string) => {
        expect(id).toBe("owner-id");
        return { maybeSingle: async () => ({ data: membership, error }) };
      } }) };
    },
  };
}

describe("protected owner identity", () => {
  const user = { id: "owner-id", email: "ilan.shahar06@gmail.com", email_confirmed_at: "2026-10-16" };
  it("rejects an auto-confirmed owner email without enrolled account membership", async () => {
    expect(await isOwner(mockDb(user), "owner-id")).toBe(false);
  });
  it("preserves an enrolled existing owner's access", async () => {
    expect(await isOwner(mockDb(user, { user_id: "owner-id" }), "owner-id")).toBe(true);
  });
  it("does not derive ownership from the email address", async () => {
    expect(await isOwner(mockDb({ ...user, email: "changed@example.com" }, { user_id: "owner-id" }), "owner-id")).toBe(true);
  });
  it("rejects unconfirmed accounts even when enrolled", async () => {
    expect(await isOwner(mockDb({ ...user, email_confirmed_at: null }, { user_id: "owner-id" }), "owner-id")).toBe(false);
  });
  it("fails closed on membership lookup errors", async () => {
    expect(await isOwner(mockDb(user, { user_id: "owner-id" }, { code: "failed" }), "owner-id")).toBe(false);
  });
  it("rejects a mismatched returned identity", async () => {
    expect(await isOwner(mockDb({ ...user, id: "another-id" }), "owner-id")).toBe(false);
  });
  it("rejects a mismatched membership", async () => {
    expect(await isOwner(mockDb(user, { user_id: "another-id" }), "owner-id")).toBe(false);
  });
});

function mockStaffDb(user: unknown, roles: unknown[] = [{ role: "support" }], profile: unknown = { is_active: true, must_change_password: false }, proven = true) {
  return {
    rpc: async () => ({ data: proven, error: null }),
    auth: { admin: { getUserById: async () => ({ data: { user } }) } },
    from: (table: string) => {
      if (table === "app_owner_accounts") return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
      if (table === "user_roles") return { select: () => ({ eq: async () => ({ data: roles, error: null }) }) };
      if (table === "staff_profiles") return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: profile, error: null }) }) }) };
      throw new Error(`unexpected table: ${table}`);
    },
  };
}

describe("verified staff identity", () => {
  it("does not activate a staff role for an unconfirmed email", async () => {
    const { actor } = await resolveActor("staff-id", mockStaffDb({ id: "staff-id", email_confirmed_at: null }));
    expect(actor.roles).toEqual([]);
    expect(actor.active).toBe(false);
    expect(can(actor, "tickets.view")).toBe(false);
  });

  it("keeps an active confirmed staff member's role", async () => {
    const { actor } = await resolveActor("staff-id", mockStaffDb({ id: "staff-id", email_confirmed_at: "2027-01-01" }));
    expect(actor.roles).toEqual(["support"]);
    expect(actor.active).toBe(true);
    expect(can(actor, "tickets.view")).toBe(true);
  });
});

it("rejects legacy auto-confirmed staff without mailbox proof", async () => {
  const { actor } = await resolveActor("staff-id", mockStaffDb({ id: "staff-id", email_confirmed_at: "2027-01-01" }, [{ role: "support" }], { is_active: true }, false));
  expect(can(actor, "tickets.view")).toBe(false);
});
