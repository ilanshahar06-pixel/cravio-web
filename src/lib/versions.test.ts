import { describe, expect, test } from "bun:test";
import { KEEP_RECENT_VERSIONS, toggleStar, trimVersions } from "./versions";

const v = (i: number, favorite = false) => ({ id: `v${i}`, favorite });

describe("versions", () => {
  test("keeps the last 10 unstarred and every starred one, in order", () => {
    const list = [v(0, true), ...Array.from({ length: 15 }, (_, i) => v(i + 1))];
    const out = trimVersions(list);
    expect(out[0]!.id).toBe("v0");
    expect(out.filter((x) => !x.favorite)).toHaveLength(KEEP_RECENT_VERSIONS);
    expect(out.at(-1)!.id).toBe("v15");
  });
  test("a 4th star is refused; unstarring always works", () => {
    const list = [v(1, true), v(2, true), v(3, true), v(4)];
    expect(toggleStar(list, "v4")).toEqual({ ok: false, reason: "limit" });
    const r = toggleStar(list, "v1");
    expect(r.ok && r.versions[0]!.favorite).toBe(false);
    expect(toggleStar(list, "nope")).toEqual({ ok: false, reason: "missing" });
  });
});
