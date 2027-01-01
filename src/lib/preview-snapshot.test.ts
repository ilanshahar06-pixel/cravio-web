import { describe, expect, test } from "bun:test";
import { SNAPSHOT_HOOK, fitSize, readSnapshotResult } from "./preview-snapshot";

describe("preview snapshot", () => {
  test("the hook is one script that parses and loads nothing from outside", () => {
    const m = SNAPSHOT_HOOK.match(/^<script>([\s\S]*)<\/script>$/);
    expect(m).not.toBeNull();
    expect(m![1]).not.toContain("</script");
    expect(m![1]).not.toMatch(/https?:\/\//);
    expect(m![1]).toContain("m.origin!==PO");
    expect(() => new Function(m![1])).not.toThrow();
  });

  test("reads only its own answer, and only image data", () => {
    const ok = "data:image/jpeg;base64,AAAA";
    expect(readSnapshotResult({ __cravioSnapResult: { id: "a", dataUrl: ok } }, "a")).toBe(ok);
    expect(
      readSnapshotResult({ __cravioSnapResult: { id: "b", dataUrl: ok } }, "a"),
    ).toBeUndefined();
    expect(
      readSnapshotResult({ __cravioSnapResult: { id: "a", dataUrl: "javascript:x" } }, "a"),
    ).toBeNull();
    expect(readSnapshotResult({}, "a")).toBeUndefined();
  });

  test("fitSize keeps the shape inside the limit", () => {
    expect(fitSize(2560, 1440, 1280)).toEqual({ w: 1280, h: 720 });
    expect(fitSize(300, 200, 1280)).toEqual({ w: 300, h: 200 });
  });
});
