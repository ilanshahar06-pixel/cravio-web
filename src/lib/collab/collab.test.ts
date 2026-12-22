import { describe, expect, test } from "bun:test";
import { COLLAB_COPY, COLLAB_TOKEN_RE, collabChannel, initials, parseCollabMessage, peerHue, peerList } from "./collab";

describe("collaboration", () => {
  test("channel per creation", () => {
    expect(collabChannel("abc")).toBe("collab:abc");
    expect(COLLAB_TOKEN_RE.test("a".repeat(32))).toBe(true);
    expect(COLLAB_TOKEN_RE.test("x".repeat(32))).toBe(false);
  });
  test("only well-formed messages pass", () => {
    expect(parseCollabMessage({ t: "suggest", id: "1", text: "  add a score  ", by: "u", name: "Dana" })).toEqual({ t: "suggest", id: "1", text: "add a score", by: "u", name: "Dana" });
    expect(parseCollabMessage({ t: "suggest", id: "1", text: "x".repeat(1001), by: "u", name: "D" })).toBeNull();
    expect(parseCollabMessage({ t: "suggest", id: "1", text: "", by: "u", name: "D" })).toBeNull();
    expect(parseCollabMessage({ t: "built", at: 5 })).toEqual({ t: "built", at: 5 });
    expect(parseCollabMessage({ t: "built", at: "5" })).toBeNull();
    expect(parseCollabMessage({ t: "drop-tables" })).toBeNull();
    expect(parseCollabMessage(null)).toBeNull();
  });
  test("presence: owner first, once each, by arrival", () => {
    const list = peerList({
      k1: [{ id: "b", name: "Ben", at: 2 }],
      k2: [{ id: "o", name: "Owner", owner: true, at: 9 }],
      k3: [{ id: "a", name: "Ada", at: 1 }],
      k4: [{ id: "a", name: "Ada (tab 2)", at: 3 }],
    });
    expect(list.map((p) => p.id)).toEqual(["o", "a", "b"]);
  });
  test("avatars", () => {
    expect(initials("Dana Levi")).toBe("DL");
    expect(initials("  ")).toBe("?");
    expect(peerHue("x")).toBe(peerHue("x"));
    expect(peerHue("user-1")).toBeGreaterThanOrEqual(0);
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(COLLAB_COPY.en).sort();
    for (const c of Object.values(COLLAB_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
  });
});
