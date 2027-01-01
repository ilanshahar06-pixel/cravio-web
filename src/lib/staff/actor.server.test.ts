import { describe, expect, it } from "vitest";
import { isOwner } from "./actor.server";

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