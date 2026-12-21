import { describe, expect, test } from "bun:test";
import { MAX_SEEN_PROJECTS, readSeenMap, seenFor, withSeen } from "./seen-sync";

describe("synced read state", () => {
  test("reads only well-formed entries", () => {
    const m = readSeenMap({ cravio_seen: { a: [3, 10], b: "x", c: [1] } });
    expect(m).toEqual({ a: [3, 10] });
    expect(readSeenMap(null)).toEqual({});
  });
  test("never goes back, and forgets the oldest when full", () => {
    let m = withSeen({}, "p", 5, 1);
    m = withSeen(m, "p", 2, 2);
    expect(seenFor(m, "p")).toBe(5);
    for (let i = 0; i < MAX_SEEN_PROJECTS + 5; i++) m = withSeen(m, `id${i}`, 1, 10 + i);
    expect(Object.keys(m)).toHaveLength(MAX_SEEN_PROJECTS);
    expect(m.p).toBeUndefined();
    expect(seenFor(m, `id${MAX_SEEN_PROJECTS + 4}`)).toBe(1);
  });
});
