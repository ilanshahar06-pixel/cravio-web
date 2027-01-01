// Cloud Save for creations (window.cravioCloud): the rules shared by the page, the server and the
// tests. A creation asks through postMessage (it stays sandboxed, without allow-same-origin);
// Cravio checks every request here, answers from the cloud when it can, and otherwise from this
// device, so a creation keeps working before the database update, offline or signed out.
import { storageScope } from "./creation-storage";

export const CLOUD_SCOPES = ["private", "shared"] as const;
export type CloudScope = (typeof CLOUD_SCOPES)[number];
export const CLOUD_OPS = ["get", "set", "remove", "list"] as const;
export type CloudOp = (typeof CLOUD_OPS)[number];

/** Longest key, in characters. */
export const CLOUD_KEY_MAX = 200;
/** Largest value, in bytes of JSON (the database checks the same). */
export const CLOUD_VALUE_MAX_BYTES = 16_384;
/** Most keys in one save. */
export const CLOUD_MAX_KEYS = 200;
/** Where the device copy lives (one entry per creation and scope). */
export const CLOUD_LOCAL_PREFIX = "cravio_cc:";

/** Which creation a save belongs to, as the page knows it. */
export type CloudTarget =
  | { kind: "project"; projectId: string } // the owner's builder
  | { kind: "publish"; slug: string } // /p/<slug>
  | { kind: "share"; shareId: string }; // /s/<shareId>

export type CloudRequest = { id: number; op: CloudOp; scope: CloudScope; key?: string; value?: unknown };

/** Why the cloud did not answer: the first five fall back to this device, the rest are errors. */
export type CloudReason = "migration" | "signIn" | "sharedOff" | "offline" | "unavailable" | "forbidden" | "invalid" | "size" | "keys" | "rate";
const FALLBACK: readonly CloudReason[] = ["migration", "signIn", "sharedOff", "offline", "unavailable"];
export const fallsBackToDevice = (r: CloudReason) => FALLBACK.includes(r);

export function isCloudKey(k: unknown): k is string {
  return typeof k === "string" && k.length >= 1 && k.length <= CLOUD_KEY_MAX && !/[\u0000-\u001f\u007f]/.test(k);
}

const bytes = (s: string) => new TextEncoder().encode(s).length;

/** The value as JSON within the size cap, or why not. */
export function encodeCloudValue(v: unknown): { ok: true; json: string } | { ok: false; reason: "invalid" | "size" } {
  if (v === undefined || typeof v === "function" || typeof v === "symbol" || typeof v === "bigint") return { ok: false, reason: "invalid" };
  let json: string | undefined;
  try {
    json = JSON.stringify(v);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (json === undefined) return { ok: false, reason: "invalid" };
  if (bytes(json) > CLOUD_VALUE_MAX_BYTES) return { ok: false, reason: "size" };
  return { ok: true, json };
}

export function decodeCloudValue(json: string | null | undefined): unknown {
  if (json == null) return null;
  try {
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}

/** A creation's request, checked, or null: it must name this creation and be well formed. */
export function readCloudRequest(data: unknown, scope: string): CloudRequest | null {
  const m = (data as { __cravioCloud?: Record<string, unknown> } | null)?.__cravioCloud;
  if (!m || typeof m !== "object" || m.scope !== scope) return null;
  const id = m.id;
  if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || id > 1e9) return null;
  if (!(CLOUD_OPS as readonly unknown[]).includes(m.op)) return null;
  const op = m.op as CloudOp;
  const cloudScope: CloudScope = m.shared === true ? "shared" : "private";
  if (op === "list") return { id, op, scope: cloudScope };
  if (!isCloudKey(m.key)) return null;
  if (op === "set") return { id, op, scope: cloudScope, key: m.key, value: m.value };
  return { id, op, scope: cloudScope, key: m.key };
}

export type CloudReply = { __cravioCloudReply: { scope: string; id: number; op: CloudOp; ok: boolean; value?: unknown; keys?: string[]; source: "cloud" | "device"; error?: string } };

export function cloudReply(scope: string, req: Pick<CloudRequest, "id" | "op">, r: { ok: true; value?: unknown; keys?: string[]; source: "cloud" | "device" } | { ok: false; error: string; source: "cloud" | "device" }): CloudReply {
  return { __cravioCloudReply: { scope, id: req.id, op: req.op, ...r } };
}

// ---------- Access (server) ----------

/**
 * Who may use which save. Private: any signed-in person, for their own save. Shared: signed-in
 * people, only where the owner turned shared saves on for that way in (the owner always may).
 */
export function cloudAccess(a: {
  scope: CloudScope;
  signedIn: boolean;
  via: CloudTarget["kind"];
  isProjectOwner: boolean;
  settings: { sharedPublish: boolean; sharedLink: boolean } | null;
}): "ok" | "signIn" | "sharedOff" | "forbidden" {
  if (!a.signedIn) return "signIn";
  if (a.via === "project" && !a.isProjectOwner) return "forbidden";
  if (a.scope === "private") return "ok";
  if (a.isProjectOwner && (a.settings?.sharedPublish || a.settings?.sharedLink)) return "ok";
  if (a.via === "publish" && a.settings?.sharedPublish) return "ok";
  if (a.via === "share" && a.settings?.sharedLink) return "ok";
  return "sharedOff";
}

/** Whose save a row belongs to: the person for private, the creation's owner for shared. */
export const cloudOwnerFor = (scope: CloudScope, userId: string, projectOwnerId: string) => (scope === "private" ? userId : projectOwnerId);

/** A database error as a reason (never its text). */
export function cloudDbReason(e: { message?: string; code?: string } | null | undefined): CloudReason {
  const m = e?.message ?? "";
  if (/cloud_value_too_large/.test(m)) return "size";
  if (/cloud_too_many_keys/.test(m)) return "keys";
  if (/cloud_rate_limited/.test(m)) return "rate";
  if (/invalid_cloud_write/.test(m)) return "invalid";
  if (e?.code && ["42P01", "42703", "PGRST204", "PGRST205", "PGRST202"].includes(e.code)) return "migration";
  if (/relation .* does not exist|could not find the (table|function)|schema cache/i.test(m)) return "migration";
  return "unavailable";
}

// ---------- This device (fallback and offline copy) ----------

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type DeviceSave = Record<string, string>; // key → JSON

export const cloudLocalKey = (scope: string, cloudScope: CloudScope) => `${CLOUD_LOCAL_PREFIX}${storageScope(scope)}:${cloudScope === "shared" ? "s" : "p"}`;

function readDevice(store: Store | null, k: string): DeviceSave {
  try {
    const v = JSON.parse(store?.getItem(k) ?? "{}") as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: DeviceSave = {};
    for (const [key, json] of Object.entries(v as Record<string, unknown>)) if (isCloudKey(key) && typeof json === "string") out[key] = json;
    return out;
  } catch {
    return {};
  }
}

function writeDevice(store: Store | null, k: string, d: DeviceSave): void {
  try {
    if (Object.keys(d).length) store?.setItem(k, JSON.stringify(d));
    else store?.removeItem(k);
  } catch {
    // Full or blocked storage: the answer still goes back to the creation.
  }
}

/**
 * Answers a request from this device's copy. Private and shared saves, and each creation, are
 * kept apart. Same limits as the cloud.
 */
export function deviceCloudOp(store: Store | null, scope: string, req: CloudRequest): { ok: true; value?: unknown; keys?: string[] } | { ok: false; reason: CloudReason } {
  const k = cloudLocalKey(scope, req.scope);
  const d = readDevice(store, k);
  if (req.op === "list") return { ok: true, keys: Object.keys(d).sort() };
  const key = req.key!;
  if (req.op === "get") return { ok: true, value: key in d ? decodeCloudValue(d[key]) : null };
  if (req.op === "remove") {
    delete d[key];
    writeDevice(store, k, d);
    return { ok: true };
  }
  const enc = encodeCloudValue(req.value);
  if (!enc.ok) return { ok: false, reason: enc.reason };
  if (!(key in d) && Object.keys(d).length >= CLOUD_MAX_KEYS) return { ok: false, reason: "keys" };
  d[key] = enc.json;
  writeDevice(store, k, d);
  return { ok: true };
}

/** Keeps the device copy in step after the cloud answered (so it still works offline later). */
export function mirrorToDevice(store: Store | null, scope: string, req: CloudRequest, cloud: { value?: unknown }): void {
  if (req.op === "list") return;
  if (req.op === "get") {
    const r = cloud.value == null ? { op: "remove" as const } : { op: "set" as const, value: cloud.value };
    deviceCloudOp(store, scope, { ...req, ...r });
    return;
  }
  deviceCloudOp(store, scope, req);
}

// ---------- The creation's side (inside the injected script) ----------

/**
 * window.cravioCloud for the creation: get/set/remove/list (each returns a Promise), and watch()
 * to follow a shared value as other people change it. `{ shared: true }` uses the shared save.
 */
export function cloudClientScript(scopeJson: string): string {
  return `var CS=${scopeJson},CP={},CN=0,PO="";try{PO=new URL(document.referrer).origin}catch(e){}function creq(op,k,v,o){return new Promise(function(res,rej){var id=++CN,m={__cravioCloud:{scope:CS,id:id,op:op,shared:!!(o&&o.shared)}};if(k!==undefined)m.__cravioCloud.key=String(k);if(op==="set")m.__cravioCloud.value=v;CP[id]={res:res,rej:rej};try{parent.postMessage(m,"*")}catch(e){delete CP[id];rej(e);return}setTimeout(function(){if(CP[id]){delete CP[id];rej(new Error("timeout"))}},15000)})}try{window.addEventListener("message",function(e){if(e.source!==parent||e.origin!==PO)return;var r=e.data&&e.data.__cravioCloudReply;if(!r||r.scope!==CS||!CP[r.id])return;var p=CP[r.id];delete CP[r.id];window.cravioCloud.source=r.source;if(r.ok)p.res(r.op==="list"?r.keys:r.op==="get"?r.value:true);else p.rej(new Error(r.error||"failed"))})}catch(e){}window.cravioCloud={source:null,get:function(k,o){return creq("get",k,undefined,o)},set:function(k,v,o){return creq("set",k,v,o)},remove:function(k,o){return creq("remove",k,undefined,o)},list:function(o){return creq("list",undefined,undefined,o)},watch:function(k,cb,o){var last,stop=false,ms=Math.max(3000,(o&&o.every)||5000);function tick(){if(stop)return;creq("get",k,undefined,o).then(function(v){var s=JSON.stringify(v);if(s!==last){last=s;try{cb(v)}catch(e){}}},function(){}).then(function(){if(!stop)setTimeout(tick,ms)})}tick();return function(){stop=true}}};`;
}
