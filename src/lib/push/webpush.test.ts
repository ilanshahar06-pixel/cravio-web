import { describe, expect, test } from "bun:test";
import { b64url, cleanSubscription, encryptPayload, fromB64url, isPushEndpoint, sendWebPush, vapidFromEnv, vapidHeader } from "./webpush";
import { PUSH_COPY, pushNotice } from "./push-copy";
import { pushSupport } from "./push-client";

const enc = new TextEncoder();
const subtle = crypto.subtle;

async function browserKeys() {
  const pair = (await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const raw = new Uint8Array(await subtle.exportKey("raw", pair.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return { pair, p256dh: b64url(raw), auth: b64url(auth) };
}

async function vapidKeys() {
  const pair = (await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  const jwk = await subtle.exportKey("jwk", pair.privateKey);
  const raw = new Uint8Array(await subtle.exportKey("raw", pair.publicKey));
  return { pair, publicKey: b64url(raw), privateKey: jwk.d!, subject: "mailto:ops@example.com" };
}

const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) =>
  new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt as BufferSource, info: info as BufferSource }, await subtle.importKey("raw", ikm as BufferSource, "HKDF", false, ["deriveBits"]), n * 8));

/** Decrypts like a browser does (RFC 8291), to prove the server's encryption is right. */
async function browserDecrypt(body: Uint8Array, b: Awaited<ReturnType<typeof browserKeys>>) {
  const salt = body.slice(0, 16);
  const idlen = body[20]!;
  const asPublic = body.slice(21, 21 + idlen);
  const sealed = body.slice(21 + idlen);
  const asKey = await subtle.importKey("raw", asPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: asKey }, b.pair.privateKey, 256));
  const ua = fromB64url(b.p256dh);
  const info = new Uint8Array([...enc.encode("WebPush: info\0"), ...ua, ...asPublic]);
  const ikm = await hkdf(fromB64url(b.auth), shared, info, 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const plain = new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: nonce }, await subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), sealed));
  expect(plain[plain.length - 1]).toBe(2);
  return new TextDecoder().decode(plain.slice(0, -1));
}

describe("web push", () => {
  test("encrypted message decrypts in the browser (aes128gcm)", async () => {
    const b = await browserKeys();
    const body = await encryptPayload('{"title":"שלום ⚡"}', b);
    expect(body[16]! * 2 ** 24 + body[17]! * 2 ** 16 + body[18]! * 256 + body[19]!).toBe(4096);
    expect(await browserDecrypt(body, b)).toBe('{"title":"שלום ⚡"}');
  });

  test("VAPID header is a valid ES256 token for the push service origin", async () => {
    const v = await vapidKeys();
    const h = await vapidHeader("https://fcm.googleapis.com/fcm/send/abc", v, 1_700_000_000_000);
    const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(h)!;
    expect(m[4]).toBe(v.publicKey);
    const claims = JSON.parse(new TextDecoder().decode(fromB64url(m[2]!)));
    expect(claims).toEqual({ aud: "https://fcm.googleapis.com", exp: 1_700_000_000 + 43200, sub: "mailto:ops@example.com" });
    const ok = await subtle.verify({ name: "ECDSA", hash: "SHA-256" }, v.pair.publicKey, fromB64url(m[3]!), enc.encode(`${m[1]}.${m[2]}`));
    expect(ok).toBe(true);
  });

  test("only real push services, only well-formed subscriptions", async () => {
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/x")).toBe(true);
    expect(isPushEndpoint("https://web.push.apple.com/QW")).toBe(true);
    expect(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/x")).toBe(true);
    expect(isPushEndpoint("http://fcm.googleapis.com/x")).toBe(false);
    expect(isPushEndpoint("https://evil.example/fcm.googleapis.com")).toBe(false);
    expect(isPushEndpoint("https://169.254.169.254/latest")).toBe(false);
    const b = await browserKeys();
    expect(cleanSubscription({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys: { p256dh: b.p256dh, auth: b.auth } })).not.toBeNull();
    expect(cleanSubscription({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys: { p256dh: "abc", auth: b.auth } })).toBeNull();
    expect(cleanSubscription({ endpoint: "https://localhost/x", keys: { p256dh: b.p256dh, auth: b.auth } })).toBeNull();
  });

  test("no VAPID keys means push is off; bad keys are ignored", async () => {
    expect(vapidFromEnv({})).toBeNull();
    expect(vapidFromEnv({ VAPID_PUBLIC_KEY: "x", VAPID_PRIVATE_KEY: "y" })).toBeNull();
    const v = await vapidKeys();
    expect(vapidFromEnv({ VAPID_PUBLIC_KEY: v.publicKey, VAPID_PRIVATE_KEY: v.privateKey })?.subject).toBeTruthy();
  });

  test("sending posts an encrypted body; 410 means the browser left", async () => {
    const v = await vapidKeys();
    const b = await browserKeys();
    const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/x", p256dh: b.p256dh, auth: b.auth };
    let seen: RequestInit | undefined;
    const ok = (async (_u: string, init: RequestInit) => ((seen = init), new Response(null, { status: 201 }))) as unknown as typeof fetch;
    expect(await sendWebPush(sub, pushNotice("build", "en", { name: "Snake", url: "/build/1" }), v, ok)).toBe("sent");
    expect((seen!.headers as Record<string, string>)["Content-Encoding"]).toBe("aes128gcm");
    expect(JSON.parse(await browserDecrypt(seen!.body as Uint8Array, b)).body).toContain("Snake");
    const gone = (async () => new Response(null, { status: 410 })) as unknown as typeof fetch;
    expect(await sendWebPush(sub, pushNotice("test", "he", { url: "/" }), v, gone)).toBe("gone");
  });

  test("alerts and settings copy in 5 languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"]) {
      const n = pushNotice("launch", l, { name: "Neon", url: "/p/neon" });
      expect(n.body).toContain("Neon");
      expect(n.title.length).toBeGreaterThan(3);
    }
    const keys = Object.keys(PUSH_COPY.en).sort();
    for (const c of Object.values(PUSH_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
    // An unknown language reads in English.
    expect(pushNotice("build", "xx", { url: "/" }).title).toBe(pushNotice("build", "en", { url: "/" }).title);
  });

  test("iPhone outside the Home Screen is told to install", () => {
    const nav = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", platform: "iPhone", maxTouchPoints: 5 } as unknown as Navigator;
    const win = { matchMedia: () => ({ matches: false }) } as unknown as Window & typeof globalThis;
    expect(pushSupport(nav, win)).toBe("ios-install");
    expect(pushSupport(undefined, undefined)).toBe("unsupported");
  });
});
