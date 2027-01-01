import { describe, expect, test } from "bun:test";
import { isRevokedDevice } from "./auth/active-device.server";
import { runSeconds } from "./arcade/game-runs.server";

describe("revoked device protection", () => {
  test("only the exact revoked browser is rejected", () => {
    const metadata = { cravio_devices: [{ id: "phone", revoked: true }, { id: "laptop" }] };
    expect(isRevokedDevice(metadata, "phone")).toBe(true);
    expect(isRevokedDevice(metadata, "laptop")).toBe(false);
    expect(isRevokedDevice(metadata, "other")).toBe(false);
    expect(isRevokedDevice(metadata, "")).toBe(false);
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
