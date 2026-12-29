// Saved state for creations. A creation runs in a sandboxed frame without allow-same-origin, so
// its own localStorage throws. Each creation instead gets an in-memory localStorage seeded with
// what it saved last time; every change is posted to Cravio, which checks it and keeps it in the
// real localStorage under that creation's own scope. Creations never see each other's data.

import { cloudClientScript } from "./cloud-state";

/** Most a creation may keep, in characters of keys plus values. */
export const STORAGE_MAX_CHARS = 200_000;
/** Most keys a creation may keep. */
export const STORAGE_MAX_KEYS = 200;
/** Longest key. */
export const STORAGE_MAX_KEY = 200;
/** Where Cravio keeps a creation's data. */
export const STORAGE_PREFIX = "cravio_cs:";

export type CreationData = Record<string, string>;

export type StorageMessage =
  | { op: "set"; key: string; value: string }
  | { op: "remove"; key: string }
  | { op: "clear" };

/** A scope id made safe for a storage key: letters, digits and a few marks, at most 120. */
export function storageScope(id: string): string {
  return String(id).replace(/[^A-Za-z0-9:_-]/g, "_").slice(0, 120);
}

/** Total size of a creation's data, in characters. */
export function dataSize(data: CreationData): number {
  let n = 0;
  for (const [k, v] of Object.entries(data)) n += k.length + v.length;
  return n;
}

/**
 * The creation's message, checked, or null: it must name this creation's scope and carry a known
 * operation with string keys and values.
 */
export function readStorageMessage(data: unknown, scope: string): StorageMessage | null {
  const m = (data as { __cravioStorage?: Record<string, unknown> } | null)?.__cravioStorage;
  if (!m || typeof m !== "object" || m.scope !== scope) return null;
  if (m.op === "clear") return { op: "clear" };
  if (typeof m.key !== "string" || !m.key || m.key.length > STORAGE_MAX_KEY) return null;
  if (m.op === "remove") return { op: "remove", key: m.key };
  if (m.op === "set" && typeof m.value === "string") return { op: "set", key: m.key, value: m.value };
  return null;
}

/** The data after a change, or null when the change would go over the limits. */
export function applyStorageMessage(data: CreationData, msg: StorageMessage): CreationData | null {
  if (msg.op === "clear") return {};
  const next = { ...data };
  if (msg.op === "remove") {
    delete next[msg.key];
    return next;
  }
  next[msg.key] = msg.value;
  if (Object.keys(next).length > STORAGE_MAX_KEYS || dataSize(next) > STORAGE_MAX_CHARS) return null;
  return next;
}

/** Parsed saved data, keeping only string values within the limits. */
export function parseCreationData(raw: string | null): CreationData {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: CreationData = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (typeof x === "string" && k.length <= STORAGE_MAX_KEY) out[k] = x;
      if (Object.keys(out).length >= STORAGE_MAX_KEYS) break;
    }
    return dataSize(out) > STORAGE_MAX_CHARS ? {} : out;
  } catch {
    return {};
  }
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export function loadCreationData(scope: string, store: Store | null = browserStore()): CreationData {
  try {
    return parseCreationData(store?.getItem(STORAGE_PREFIX + storageScope(scope)) ?? null);
  } catch {
    return {};
  }
}

export function saveCreationData(scope: string, data: CreationData, store: Store | null = browserStore()): void {
  try {
    const key = STORAGE_PREFIX + storageScope(scope);
    if (Object.keys(data).length === 0) store?.removeItem(key);
    else store?.setItem(key, JSON.stringify(data));
  } catch {
    // Full or blocked storage: the creation keeps working from memory.
  }
}

/** JSON that is safe inside a <script>. */
function inline(v: unknown): string {
  return JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, " ");
}

/**
 * The script a creation's page starts with: localStorage (and window.cravioStorage) backed by
 * memory, seeded with the saved data, posting each change to Cravio. sessionStorage is memory only.
 * It also defines window.cravioCloud (Cloud Save, see cloud-state.ts).
 */
export function storageHook(scope: string, seed: CreationData): string {
  return `<script>(function(){var S=${inline(storageScope(scope))},d=${inline(seed)};function post(m){m.scope=S;try{parent.postMessage({__cravioStorage:m},"*")}catch(e){}}function mk(mem,send){var x={getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null},setItem:function(k,v){k=String(k);v=String(v);mem[k]=v;if(send)post({op:"set",key:k,value:v})},removeItem:function(k){k=String(k);delete mem[k];if(send)post({op:"remove",key:k})},clear:function(){for(var k in mem)delete mem[k];if(send)post({op:"clear"})},key:function(i){return Object.keys(mem)[i]||null}};Object.defineProperty(x,"length",{get:function(){return Object.keys(mem).length}});return x}var ls=mk(d,true),ss=mk({},false);window.cravioStorage=ls;try{Object.defineProperty(window,"localStorage",{value:ls,configurable:true})}catch(e){}try{window.sessionStorage.getItem("x")}catch(e){try{Object.defineProperty(window,"sessionStorage",{value:ss,configurable:true})}catch(_){}}${cloudClientScript(inline(storageScope(scope)))}})();</script>`;
}

/** The creation's page with the storage script first, keeping its <!DOCTYPE> first. */
export function withStorage(code: string, scope: string, seed: CreationData): string {
  const hook = storageHook(scope, seed);
  const m = /^\s*<!doctype[^>]*>/i.exec(code);
  return m ? m[0] + hook + code.slice(m[0].length) : hook + code;
}
