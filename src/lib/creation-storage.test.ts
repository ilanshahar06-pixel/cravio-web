import { describe, expect, it } from "vitest";
import { runInNewContext } from "node:vm";
import {
  applyStorageMessage,
  dataSize,
  loadCreationData,
  parseCreationData,
  readStorageMessage,
  saveCreationData,
  storageHook,
  storageScope,
  withStorage,
  STORAGE_MAX_CHARS,
  STORAGE_MAX_KEYS,
  STORAGE_PREFIX,
} from "./creation-storage";

function memoryStore() {
  const d: Record<string, string> = {};
  return {
    d,
    getItem: (k: string) => (k in d ? d[k]! : null),
    setItem: (k: string, v: string) => void (d[k] = v),
    removeItem: (k: string) => void delete d[k],
  };
}

describe("creation storage bridge", () => {
  it("scopes are safe storage keys", () => {
    expect(storageScope("build:abc-123")).toBe("build:abc-123");
    expect(storageScope("x<y>\"z")).toBe("x_y__z");
    expect(storageScope("a".repeat(500))).toHaveLength(120);
  });

  it("accepts only messages for this scope with a known shape", () => {
    const m = (x: unknown) => ({ __cravioStorage: x });
    expect(readStorageMessage(m({ scope: "s", op: "set", key: "k", value: "v" }), "s")).toEqual({ op: "set", key: "k", value: "v" });
    expect(readStorageMessage(m({ scope: "s", op: "remove", key: "k" }), "s")).toEqual({ op: "remove", key: "k" });
    expect(readStorageMessage(m({ scope: "s", op: "clear" }), "s")).toEqual({ op: "clear" });
    expect(readStorageMessage(m({ scope: "other", op: "clear" }), "s")).toBeNull();
    expect(readStorageMessage(m({ scope: "s", op: "set", key: "k", value: 5 }), "s")).toBeNull();
    expect(readStorageMessage(m({ scope: "s", op: "set", key: "", value: "v" }), "s")).toBeNull();
    expect(readStorageMessage(m({ scope: "s", op: "set", key: "k".repeat(201), value: "v" }), "s")).toBeNull();
    expect(readStorageMessage(m({ scope: "s", op: "drop" }), "s")).toBeNull();
    expect(readStorageMessage(null, "s")).toBeNull();
    expect(readStorageMessage({ other: 1 }, "s")).toBeNull();
  });

  it("applies changes within the limits and refuses those beyond", () => {
    const a = applyStorageMessage({}, { op: "set", key: "score", value: "10" })!;
    expect(a).toEqual({ score: "10" });
    expect(applyStorageMessage(a, { op: "remove", key: "score" })).toEqual({});
    expect(applyStorageMessage(a, { op: "clear" })).toEqual({});
    expect(applyStorageMessage({}, { op: "set", key: "big", value: "x".repeat(STORAGE_MAX_CHARS) })).toBeNull();
    const many = Object.fromEntries(Array.from({ length: STORAGE_MAX_KEYS }, (_, i) => [`k${i}`, "1"]));
    expect(applyStorageMessage(many, { op: "set", key: "one-more", value: "1" })).toBeNull();
    expect(applyStorageMessage(many, { op: "set", key: "k0", value: "2" })).not.toBeNull();
    expect(dataSize({ ab: "cde" })).toBe(5);
  });

  it("parses saved data defensively", () => {
    expect(parseCreationData(null)).toEqual({});
    expect(parseCreationData("not json")).toEqual({});
    expect(parseCreationData("[1,2]")).toEqual({});
    expect(parseCreationData(JSON.stringify({ a: "1", b: 2 }))).toEqual({ a: "1" });
  });

  it("keeps each scope separately and removes empty data", () => {
    const store = memoryStore();
    saveCreationData("build:1", { a: "1" }, store);
    saveCreationData("build:2", { b: "2" }, store);
    expect(loadCreationData("build:1", store)).toEqual({ a: "1" });
    expect(loadCreationData("build:2", store)).toEqual({ b: "2" });
    saveCreationData("build:1", {}, store);
    expect(store.d[STORAGE_PREFIX + "build:1"]).toBeUndefined();
  });

  it("the page script gives the creation a working, seeded localStorage and posts changes", () => {
    const posted: unknown[] = [];
    const win: Record<string, unknown> = {
      parent: { postMessage: (m: unknown) => posted.push(m) },
    };
    Object.defineProperty(win, "localStorage", { get() { throw new Error("SecurityError"); }, configurable: true });
    Object.defineProperty(win, "sessionStorage", { get() { throw new Error("SecurityError"); }, configurable: true });
    const script = storageHook("build:p1", { best: "7" }).replace(/^<script>|<\/script>$/g, "");
    runInNewContext(script, Object.assign(win, { window: win }));
    const ls = win.localStorage as Storage;
    expect(ls.getItem("best")).toBe("7");
    ls.setItem("best", "9");
    expect(ls.getItem("best")).toBe("9");
    expect(ls.length).toBe(1);
    ls.removeItem("best");
    expect(ls.getItem("best")).toBeNull();
    expect(posted).toEqual([
      { __cravioStorage: { op: "set", key: "best", value: "9", scope: "build:p1" } },
      { __cravioStorage: { op: "remove", key: "best", scope: "build:p1" } },
    ]);
    expect(win.cravioStorage).toBe(ls);
    (win.sessionStorage as Storage).setItem("tmp", "1");
    expect(posted).toHaveLength(2);
  });

  it("seed data cannot break out of the script tag", () => {
    const hook = storageHook("s", { x: "</script><script>alert(1)</script>" });
    expect(hook.match(/<\/script>/g)).toHaveLength(1);
  });

  it("keeps <!DOCTYPE> first", () => {
    expect(withStorage("<!DOCTYPE html><html></html>", "s", {}).startsWith("<!DOCTYPE html><script>")).toBe(true);
    expect(withStorage("<html></html>", "s", {}).startsWith("<script>")).toBe(true);
  });
});
