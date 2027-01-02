import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { assertActiveDevice, isRevokedDevice } from "./auth/active-device.server";
import { runSeconds } from "./arcade/game-runs.server";

describe("revoked device protection", () => {
  test("only the exact revoked browser is rejected", () => {
    const metadata = { cravio_devices: [{ id: "phone", revoked: true }, { id: "laptop" }] };
    expect(isRevokedDevice(metadata, "phone")).toBe(true);
    expect(isRevokedDevice(metadata, "laptop")).toBe(false);
    expect(isRevokedDevice(metadata, "other")).toBe(false);
    expect(isRevokedDevice(metadata, "")).toBe(false);
  });

  test("a revoked device is rejected before protected project work", async () => {
    const metadata = { cravio_devices: [{ id: "phone", revoked: true }, { id: "laptop" }] };
    const context = { supabase: { auth: { getUser: async () => ({ data: { user: { user_metadata: metadata } } }) } } };
    await expect(assertActiveDevice(context, "phone")).rejects.toThrow("DEVICE_REVOKED");
    await expect(assertActiveDevice(context, "laptop")).resolves.toBeUndefined();
    await expect(assertActiveDevice(context, "")).rejects.toThrow("DEVICE_REVOKED");
  });

  test("a session no longer recognized by auth cannot read or restore creations", async () => {
    const context = { supabase: { auth: { getUser: async () => ({ data: { user: null } }) } } };
    await expect(assertActiveDevice(context, "laptop")).rejects.toThrow("DEVICE_REVOKED");
  });

  test("private project reads and deletes both enforce device revocation", () => {
    const source = readFileSync(new URL("./projects.functions.ts", import.meta.url), "utf8");
    for (const name of ["getMyProject", "deleteProject"]) {
      const start = source.indexOf(`export const ${name}`);
      const end = source.indexOf("\nexport const", start + 1);
      const block = source.slice(start, end);
      expect(block).toContain('await import("./auth/active-device.server")');
      expect(block).toContain("await assertActiveDevice(context);");
    }
  });
});

describe("game run proof", () => {
  test("a run must have real elapsed time and cannot exceed the limit", () => {
    const start = "2027-01-01T00:00:00.000Z";
    expect(runSeconds(start, Date.parse(start))).toBeNull();
    expect(runSeconds(start, Date.parse(start) + 2500)).toBe(3);
    expect(runSeconds(start, Date.parse(start) + 6 * 3600 * 1000 + 1000)).toBeNull();
  });
});
