import { describe, expect, test } from "bun:test";
import { PROBE_HOOK, readProbeResult } from "./preview-probe";

describe("readProbeResult", () => {
  test("reads one answer per point and ignores other probes", () => {
    const data = { __cravioProbeResult: { id: "a", items: ['button "Go"', null, 5, "  "] } };
    expect(readProbeResult(data, "a", 3)).toEqual(['button "Go"', null, null]);
    expect(readProbeResult(data, "b", 3)).toBeNull();
    expect(readProbeResult({ other: 1 }, "a", 1)).toBeNull();
    expect(readProbeResult(null, "a", 1)).toBeNull();
  });
  test("caps long names", () => {
    const data = { __cravioProbeResult: { id: "x", items: ["x".repeat(200)] } };
    expect(readProbeResult(data, "x", 1)![0]!.length).toBe(80);
  });
  test("the hook only answers its parent", () => {
    expect(PROBE_HOOK).toContain("m.source!==parent");
    expect(PROBE_HOOK).toContain("m.origin!==PO");
    expect(PROBE_HOOK).toContain("\\s+");
  });
});
