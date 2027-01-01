import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import {
  CLOUD_MAX_KEYS,
  CLOUD_VALUE_MAX_BYTES,
  cloudAccess,
  cloudDbReason,
  cloudLocalKey,
  cloudOwnerFor,
  cloudReply,
  decodeCloudValue,
  deviceCloudOp,
  encodeCloudValue,
  fallsBackToDevice,
  isCloudKey,
  mirrorToDevice,
  readCloudRequest,
  type CloudRequest,
} from "./cloud-state";
import { storageHook } from "./creation-storage";

const memStore = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};

describe("cloud save: keys and values", () => {
  it("accepts normal keys and refuses empty, long or control-character keys", () => {
    expect(isCloudKey("todo-list")).toBe(true);
    expect(isCloudKey("x".repeat(200))).toBe(true);
    expect(isCloudKey("")).toBe(false);
    expect(isCloudKey("x".repeat(201))).toBe(false);
    expect(isCloudKey("a\nb")).toBe(false);
    expect(isCloudKey(5)).toBe(false);
  });

  it("stores JSON values up to 16 KB (in bytes, so non-Latin text counts right)", () => {
    expect(encodeCloudValue({ done: [1, 2] })).toEqual({ ok: true, json: '{"done":[1,2]}' });
    expect(encodeCloudValue(null)).toEqual({ ok: true, json: "null" });
    expect(encodeCloudValue("x".repeat(CLOUD_VALUE_MAX_BYTES - 2)).ok).toBe(true);
    expect(encodeCloudValue("x".repeat(CLOUD_VALUE_MAX_BYTES))).toEqual({ ok: false, reason: "size" });
    expect(encodeCloudValue("ש".repeat(9000))).toEqual({ ok: false, reason: "size" }); // 18 KB in UTF-8
    expect(encodeCloudValue(undefined)).toEqual({ ok: false, reason: "invalid" });
    expect(encodeCloudValue(() => 1)).toEqual({ ok: false, reason: "invalid" });
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(encodeCloudValue(loop)).toEqual({ ok: false, reason: "invalid" });
    expect(decodeCloudValue("{bad")).toBeNull();
  });
});

describe("cloud save: requests from the creation", () => {
  it("reads only well-formed requests for this creation", () => {
    expect(readCloudRequest({ __cravioCloud: { scope: "pub:a", id: 1, op: "get", key: "k" } }, "pub:a")).toEqual({ id: 1, op: "get", scope: "private", key: "k" });
    expect(readCloudRequest({ __cravioCloud: { scope: "pub:a", id: 2, op: "set", key: "k", value: [1], shared: true } }, "pub:a")).toEqual({ id: 2, op: "set", scope: "shared", key: "k", value: [1] });
    expect(readCloudRequest({ __cravioCloud: { scope: "pub:a", id: 3, op: "list" } }, "pub:a")).toEqual({ id: 3, op: "list", scope: "private" });
    // another creation, bad id, unknown op, missing key
    expect(readCloudRequest({ __cravioCloud: { scope: "pub:b", id: 1, op: "get", key: "k" } }, "pub:a")).toBeNull();
    expect(readCloudRequest({ __cravioCloud: { scope: "pub:a", id: 0, op: "get", key: "k" } }, "pub:a")).toBeNull();
    expect(readCloudRequest({ __cravioCloud: { scope: "pub:a", id: 1, op: "drop", key: "k" } }, "pub:a")).toBeNull();
    expect(readCloudRequest({ __cravioCloud: { scope: "pub:a", id: 1, op: "set" } }, "pub:a")).toBeNull();
    expect(readCloudRequest("nope", "pub:a")).toBeNull();
  });
});

describe("cloud save: who may use which save", () => {
  const off = { sharedPublish: false, sharedLink: false };
  it("private saves need sign-in and belong to that person", () => {
    expect(cloudAccess({ scope: "private", signedIn: false, via: "publish", isProjectOwner: false, settings: off })).toBe("signIn");
    expect(cloudAccess({ scope: "private", signedIn: true, via: "publish", isProjectOwner: false, settings: off })).toBe("ok");
    expect(cloudOwnerFor("private", "visitor", "owner")).toBe("visitor");
  });

  it("shared saves need the owner's switch for that way in", () => {
    expect(cloudAccess({ scope: "shared", signedIn: true, via: "publish", isProjectOwner: false, settings: off })).toBe("sharedOff");
    expect(cloudAccess({ scope: "shared", signedIn: true, via: "publish", isProjectOwner: false, settings: { sharedPublish: true, sharedLink: false } })).toBe("ok");
    expect(cloudAccess({ scope: "shared", signedIn: true, via: "share", isProjectOwner: false, settings: { sharedPublish: true, sharedLink: false } })).toBe("sharedOff");
    expect(cloudAccess({ scope: "shared", signedIn: true, via: "share", isProjectOwner: false, settings: { sharedPublish: false, sharedLink: true } })).toBe("ok");
    expect(cloudAccess({ scope: "shared", signedIn: true, via: "share", isProjectOwner: false, settings: null })).toBe("sharedOff");
    // everyone's shared rows are filed under the creation's owner, so they see one save
    expect(cloudOwnerFor("shared", "visitor", "owner")).toBe("owner");
  });

  it("the builder target is for the owner only", () => {
    expect(cloudAccess({ scope: "private", signedIn: true, via: "project", isProjectOwner: false, settings: off })).toBe("forbidden");
    expect(cloudAccess({ scope: "shared", signedIn: true, via: "project", isProjectOwner: true, settings: { sharedPublish: false, sharedLink: true } })).toBe("ok");
    expect(cloudAccess({ scope: "shared", signedIn: true, via: "project", isProjectOwner: true, settings: off })).toBe("sharedOff");
  });

  it("turns database errors into reasons, never raw text", () => {
    expect(cloudDbReason({ code: "42P01", message: 'relation "creation_cloud_state" does not exist' })).toBe("migration");
    expect(cloudDbReason({ code: "PGRST202", message: "Could not find the function" })).toBe("migration");
    expect(cloudDbReason({ message: "cloud_value_too_large" })).toBe("size");
    expect(cloudDbReason({ message: "cloud_too_many_keys" })).toBe("keys");
    expect(cloudDbReason({ message: "cloud_rate_limited" })).toBe("rate");
    expect(cloudDbReason({ message: "connection reset" })).toBe("unavailable");
  });
});

describe("cloud save: this device as the fallback", () => {
  const req = (r: Partial<CloudRequest>): CloudRequest => ({ id: 1, op: "get", scope: "private", ...r }) as CloudRequest;

  it("falls back for a missing table, signed-out, shared-off, offline or unavailable; errors otherwise", () => {
    for (const r of ["migration", "signIn", "sharedOff", "offline", "unavailable"] as const) expect(fallsBackToDevice(r)).toBe(true);
    for (const r of ["forbidden", "invalid", "size", "keys", "rate"] as const) expect(fallsBackToDevice(r)).toBe(false);
  });

  it("gets, sets, removes and lists, keeping private, shared and each creation apart", () => {
    const s = memStore();
    expect(deviceCloudOp(s, "pub:a", req({ op: "set", key: "todo", value: ["milk"] }))).toEqual({ ok: true });
    expect(deviceCloudOp(s, "pub:a", req({ op: "set", key: "todo", value: ["shared"], scope: "shared" }))).toEqual({ ok: true });
    expect(deviceCloudOp(s, "pub:a", req({ key: "todo" }))).toEqual({ ok: true, value: ["milk"] });
    expect(deviceCloudOp(s, "pub:a", req({ key: "todo", scope: "shared" }))).toEqual({ ok: true, value: ["shared"] });
    expect(deviceCloudOp(s, "pub:b", req({ key: "todo" }))).toEqual({ ok: true, value: null });
    expect(deviceCloudOp(s, "pub:a", req({ op: "list" }))).toEqual({ ok: true, keys: ["todo"] });
    expect(deviceCloudOp(s, "pub:a", req({ op: "remove", key: "todo" }))).toEqual({ ok: true });
    expect(deviceCloudOp(s, "pub:a", req({ key: "todo" }))).toEqual({ ok: true, value: null });
    expect(s.m.has(cloudLocalKey("pub:a", "private"))).toBe(false); // empty saves are removed
    expect(s.m.has(cloudLocalKey("pub:a", "shared"))).toBe(true);
  });

  it("applies the same limits on the device", () => {
    const s = memStore();
    expect(deviceCloudOp(s, "x", req({ op: "set", key: "big", value: "x".repeat(CLOUD_VALUE_MAX_BYTES) }))).toEqual({ ok: false, reason: "size" });
    for (let i = 0; i < CLOUD_MAX_KEYS; i++) deviceCloudOp(s, "x", req({ op: "set", key: `k${i}`, value: i }));
    expect(deviceCloudOp(s, "x", req({ op: "set", key: "one-more", value: 1 }))).toEqual({ ok: false, reason: "keys" });
    expect(deviceCloudOp(s, "x", req({ op: "set", key: "k0", value: "changed" }))).toEqual({ ok: true });
  });

  it("keeps an offline copy of what the cloud answered", () => {
    const s = memStore();
    mirrorToDevice(s, "pub:a", req({ key: "score" }), { value: 42 });
    expect(deviceCloudOp(s, "pub:a", req({ key: "score" }))).toEqual({ ok: true, value: 42 });
    mirrorToDevice(s, "pub:a", req({ key: "score" }), { value: null });
    expect(deviceCloudOp(s, "pub:a", req({ key: "score" }))).toEqual({ ok: true, value: null });
  });

  it("survives broken or blocked storage", () => {
    const broken = { getItem: () => "{not json", setItem: () => { throw new Error("full"); }, removeItem: () => {} };
    expect(deviceCloudOp(broken, "x", req({ key: "a" }))).toEqual({ ok: true, value: null });
    expect(deviceCloudOp(broken, "x", req({ op: "set", key: "a", value: 1 }))).toEqual({ ok: true });
    expect(deviceCloudOp(null, "x", req({ op: "list" }))).toEqual({ ok: true, keys: [] });
  });
});

describe("cloud save: inside the creation", () => {
  it("window.cravioCloud posts requests and resolves the matching replies", async () => {
    const posted: { __cravioCloud: Record<string, unknown> }[] = [];
    const listeners: ((e: { data: unknown; source?: unknown; origin?: string }) => void)[] = [];
    const win: Record<string, unknown> = {
      parent: { postMessage: (m: { __cravioCloud: Record<string, unknown> }) => posted.push(m) },
      addEventListener: (t: string, f: (e: { data: unknown }) => void) => t === "message" && listeners.push(f),
      setTimeout: () => 0,
      Promise,
      JSON,
      Math,
    };
    Object.defineProperty(win, "localStorage", { get() { throw new Error("SecurityError"); }, configurable: true });
    Object.defineProperty(win, "sessionStorage", { get() { throw new Error("SecurityError"); }, configurable: true });
    runInNewContext(storageHook("share:abc", {}).replace(/^<script>|<\/script>$/g, ""), Object.assign(win, { window: win }));
    const cloud = win.cravioCloud as { set: (k: string, v: unknown, o?: unknown) => Promise<unknown>; get: (k: string) => Promise<unknown>; source: unknown };

    const setP = cloud.set("list", ["a"], { shared: true });
    const getP = cloud.get("list");
    expect(posted.map((p) => p.__cravioCloud)).toEqual([
      { scope: "share:abc", id: 1, op: "set", shared: true, key: "list", value: ["a"] },
      { scope: "share:abc", id: 2, op: "get", shared: false, key: "list" },
    ]);
    const reply = (m: unknown, origin = "") => listeners.forEach((f) => f({ data: m, source: win.parent, origin }));
    reply({ __cravioCloudReply: { scope: "other", id: 2, op: "get", ok: true, value: "wrong", source: "cloud" } }); // ignored
    reply(cloudReply("share:abc", { id: 2, op: "get" }, { ok: true, value: "wrong", source: "device" }), "https://evil.test");
    reply(cloudReply("share:abc", { id: 2, op: "get" }, { ok: true, value: ["a"], source: "device" }));
    reply(cloudReply("share:abc", { id: 1, op: "set" }, { ok: false, error: "size", source: "cloud" }));
    await expect(getP).resolves.toEqual(["a"]);
    await expect(setP).rejects.toThrow("size");
    expect(cloud.source).toBe("cloud");
  });
});

describe("cloud save migration", () => {
  const sql = readFileSync(new URL("../../supabase/migrations/20261229100000_creation_cloud_state.sql", import.meta.url), "utf8");
  it("enables RLS on every table and lets only the server write", () => {
    for (const t of ["creation_cloud_settings", "creation_cloud_state", "creation_cloud_rate"]) {
      expect(sql).toMatch(new RegExp(`ALTER TABLE public\\.${t} ENABLE ROW LEVEL SECURITY`));
    }
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*TO (anon|authenticated)/);
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.cloud_state_put[^;]*TO service_role/);
  });
  it("caps values at the same size as the app", () => {
    expect(sql).toContain(`<= ${CLOUD_VALUE_MAX_BYTES}`);
  });
});
