// Prints a new VAPID key pair for Web Push. Run once: `node scripts/generate-vapid-keys.mjs`,
// then save the two values as server secrets VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (never in code).
const b64url = (b) => Buffer.from(b).toString("base64url");
const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
const pub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
const { d } = await crypto.subtle.exportKey("jwk", pair.privateKey);
console.log(`VAPID_PUBLIC_KEY=${b64url(pub)}\nVAPID_PRIVATE_KEY=${d}`);
