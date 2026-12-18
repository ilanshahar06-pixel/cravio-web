// GitHub sync through a GitHub App that Cravio's owner registers once. Secrets (server env):
// GITHUB_APP_ID, GITHUB_APP_SLUG, GITHUB_APP_PRIVATE_KEY (the .pem GitHub gives),
// GITHUB_APP_CLIENT_ID, GITHUB_APP_CLIENT_SECRET. People only click "Install" on GitHub.

const API = "https://api.github.com";
const UA = "cravio-github-sync";

export type GithubEnv = {
  appId: string;
  slug: string;
  privateKey: string;
  clientId: string;
  clientSecret: string;
};

export function githubEnv(env: Record<string, string | undefined> = process.env): GithubEnv | null {
  const appId = env.GITHUB_APP_ID?.trim();
  const slug = env.GITHUB_APP_SLUG?.trim();
  const privateKey = env.GITHUB_APP_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  const clientId = env.GITHUB_APP_CLIENT_ID?.trim();
  const clientSecret = env.GITHUB_APP_CLIENT_SECRET?.trim();
  if (!appId || !slug || !privateKey || !clientId || !clientSecret) return null;
  return { appId, slug, privateKey, clientId, clientSecret };
}

const b64url = (bytes: Uint8Array | string) => {
  const s = typeof bytes === "string" ? bytes : String.fromCharCode(...bytes);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

function pemBody(pem: string): Uint8Array {
  const b64 = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function derLength(n: number): number[] {
  if (n < 0x80) return [n];
  const bytes: number[] = [];
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return [0x80 | bytes.length, ...bytes];
}

/** Wraps a PKCS#1 RSA key (BEGIN RSA PRIVATE KEY, what GitHub gives) as PKCS#8 for WebCrypto. */
export function pkcs1ToPkcs8(pkcs1: Uint8Array): Uint8Array {
  const algId = [
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
  ];
  const version = [0x02, 0x01, 0x00];
  const octet = [0x04, ...derLength(pkcs1.length)];
  const inner = version.length + algId.length + octet.length + pkcs1.length;
  const out = new Uint8Array([0x30, ...derLength(inner), ...version, ...algId, ...octet, ...pkcs1]);
  return out;
}

async function signingKey(pem: string): Promise<CryptoKey> {
  const der = pemBody(pem);
  const pkcs8 = /BEGIN RSA PRIVATE KEY/.test(pem) ? pkcs1ToPkcs8(der) : der;
  return crypto.subtle.importKey(
    "pkcs8",
    pkcs8 as Uint8Array<ArrayBuffer>,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

/** The app's own JWT (10 minutes), used to get installation tokens. */
export async function appJwt(env: GithubEnv, now = Math.floor(Date.now() / 1000)): Promise<string> {
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ iat: now - 60, exp: now + 540, iss: env.appId }));
  const data = new TextEncoder().encode(`${head}.${body}`);
  const sig = new Uint8Array(
    await crypto.subtle.sign("RSASSA-PKCS1-v1_5", await signingKey(env.privateKey), data),
  );
  return `${head}.${body}.${b64url(sig)}`;
}

async function gh<T>(
  path: string,
  token: string,
  init: RequestInit = {},
  scheme = "Bearer",
): Promise<T> {
  const res = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
    ...init,
    headers: {
      accept: "application/vnd.github+json",
      authorization: `${scheme} ${token}`,
      "user-agent": UA,
      "x-github-api-version": "2022-11-28",
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (res.status === 204 ? null : await res.json()) as T;
}

export async function installationToken(env: GithubEnv, installationId: number): Promise<string> {
  const r = await gh<{ token: string }>(
    `/app/installations/${installationId}/access_tokens`,
    await appJwt(env),
    { method: "POST" },
  );
  return r.token;
}

export async function listInstallationRepos(
  env: GithubEnv,
  installationId: number,
): Promise<string[]> {
  const token = await installationToken(env, installationId);
  const r = await gh<{ repositories: { full_name: string }[] }>(
    "/installation/repositories?per_page=100",
    token,
  );
  return r.repositories.map((x) => x.full_name);
}

/** Exchanges the OAuth code from the install redirect and returns the installations that user can reach. */
export async function userInstallations(env: GithubEnv, code: string): Promise<number[]> {
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", "user-agent": UA },
    body: JSON.stringify({ client_id: env.clientId, client_secret: env.clientSecret, code }),
  });
  const j = (await res.json()) as { access_token?: string };
  if (!j.access_token) throw new Error("GitHub sign-in failed");
  const r = await gh<{ installations: { id: number }[] }>(
    "/user/installations?per_page=100",
    j.access_token,
  );
  return r.installations.map((i) => i.id);
}

/** Creates or updates files in one commit on the default branch (contents API, one file at a time). */
export async function commitFiles(
  env: GithubEnv,
  installationId: number,
  repo: string,
  files: Record<string, string>,
  message: string,
): Promise<string | null> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("bad repo");
  const token = await installationToken(env, installationId);
  let last: string | null = null;
  for (const [path, content] of Object.entries(files)) {
    let sha: string | undefined;
    try {
      const cur = await gh<{ sha: string; content?: string }>(
        `/repos/${repo}/contents/${encodeURIComponent(path)}`,
        token,
      );
      sha = cur.sha;
      // Same content: nothing to commit.
      if (
        cur.content &&
        atob(cur.content.replace(/\n/g, "")) === unescape(encodeURIComponent(content))
      )
        continue;
    } catch {
      /* new file */
    }
    const bytes = new TextEncoder().encode(content);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const r = await gh<{ commit: { html_url: string } }>(
      `/repos/${repo}/contents/${encodeURIComponent(path)}`,
      token,
      {
        method: "PUT",
        body: JSON.stringify({ message, content: btoa(bin), ...(sha ? { sha } : {}) }),
      },
    );
    last = r.commit.html_url;
  }
  return last;
}

// ---- Account link, kept in the person's app_metadata (they can't edit it themselves) ----

export type GithubLink = { installationId: number | null; links: Record<string, string> };

export async function readLink(userId: string): Promise<GithubLink> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
  const g = (data.user?.app_metadata as Record<string, unknown> | undefined)?.cravio_github as
    | Partial<GithubLink>
    | undefined;
  return {
    installationId: typeof g?.installationId === "number" ? g.installationId : null,
    links: { ...(g?.links ?? {}) },
  };
}

export async function writeLink(userId: string, link: GithubLink): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
  const meta = (data.user?.app_metadata ?? {}) as Record<string, unknown>;
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    app_metadata: { ...meta, cravio_github: link },
  });
  if (error) throw new Error(error.message);
}

// ---- Signed state for the install redirect ----

async function hmac(text: string): Promise<string> {
  const secret =
    process.env.GITHUB_APP_CLIENT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return b64url(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text))),
  );
}

export async function signState(
  userId: string,
  projectId: string,
  now = Date.now(),
): Promise<string> {
  const body = `${userId}.${projectId}.${now}`;
  return `${body}.${await hmac(body)}`;
}

export async function verifyState(
  state: string,
  now = Date.now(),
): Promise<{ userId: string; projectId: string } | null> {
  const parts = state.split(".");
  if (parts.length !== 4) return null;
  const [userId, projectId, at, sig] = parts;
  if (now - Number(at) > 30 * 60_000) return null;
  if ((await hmac(`${userId}.${projectId}.${at}`)) !== sig) return null;
  return { userId, projectId };
}

/** Files committed for a creation. */
export function repoFiles(name: string, code: string): Record<string, string> {
  return {
    "index.html": code,
    "README.md": `# ${name}\n\nMade with [Cravio](https://cravio-web.lovable.app). Open \`index.html\` in a browser, or turn on GitHub Pages for this repository to put it online.\n`,
  };
}

/** After a build: commits the new code if the creation is linked. Never throws. */
export async function syncAfterBuild(
  userId: string,
  projectId: string,
  name: string,
  code: string,
  prompt: string,
): Promise<void> {
  try {
    const env = githubEnv();
    if (!env || !code) return;
    const link = await readLink(userId);
    const repo = link.links[projectId];
    if (!repo || !link.installationId) return;
    await commitFiles(
      env,
      link.installationId,
      repo,
      repoFiles(name, code),
      `Cravio: ${prompt.slice(0, 72) || "update"}`,
    );
  } catch (e) {
    console.warn("[github] sync failed", e);
  }
}
