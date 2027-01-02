import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => "browser-a" }));
import { assertActiveDevice } from "./active-device.server";
const context = (devices: unknown, user = true) => ({ supabase: { auth: { getUser: async () => ({ data: { user: user ? { user_metadata: { cravio_devices: devices } } : null } }) } } });
describe("fresh browser revocation gate", () => {
  it("rejects the exact revoked device", async () => {
    await expect(assertActiveDevice(context([{ id: "browser-a", revoked: true }]))).rejects.toThrow("DEVICE_REVOKED");
  });
  it("rejects requests without a device identifier", async () => {
    await expect(assertActiveDevice(context([]), "")).rejects.toThrow("DEVICE_REVOKED");
  });
  it("rejects a missing fresh account", async () => {
    await expect(assertActiveDevice(context([], false))).rejects.toThrow("DEVICE_REVOKED");
  });
  it("allows an active browser even if another browser was removed", async () => {
    await expect(assertActiveDevice(context([{ id: "browser-b", revoked: true }]))).resolves.toBeUndefined();
  });
});
