/** What a creation actually uses, read from its code (for the Capabilities hub). */

export type StorageUse = {
  localStorage: boolean;
  sessionStorage: boolean;
  indexedDB: boolean;
  cookies: boolean;
  cloud: string | null;
};

export function detectStorage(code: string): StorageUse {
  return {
    localStorage: /\blocalStorage\b/.test(code),
    sessionStorage: /\bsessionStorage\b/.test(code),
    indexedDB: /\bindexedDB\b/.test(code),
    cookies: /document\.cookie/.test(code),
    cloud: /supabase/i.test(code) ? "Supabase" : /firebase/i.test(code) ? "Firebase" : null,
  };
}

/** Keys the creation keeps in localStorage (string literals only). */
export function storageKeys(code: string): string[] {
  const keys = new Set<string>();
  for (const m of code.matchAll(
    /localStorage\.(?:getItem|setItem|removeItem)\(\s*(["'`])([^"'`]{1,60})\1/g,
  ))
    keys.add(m[2]);
  return [...keys].slice(0, 30);
}

export const detectAuth = (code: string) =>
  /type=["']password["']/i.test(code) || /\b(sign ?in|log ?in|התחבר|כניסה)\b/i.test(code);
export const detectPayments = (code: string) =>
  /stripe|paypal|checkout|lemonsqueezy|paddle/i.test(code);
export const detectEmails = (code: string) => /mailto:|emailjs|type=["']email["']/i.test(code);

export type SecurityIssue = {
  id: "secret" | "eval" | "docwrite" | "http" | "blank" | "innerhtml";
  count: number;
};

/** Simple static checks: leaked keys, eval, document.write, http://, target=_blank without rel. */
export function securityScan(code: string): SecurityIssue[] {
  const count = (re: RegExp) => (code.match(re) ?? []).length;
  const issues: SecurityIssue[] = [
    {
      id: "secret",
      count: count(
        /\b(?:sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|xox[bp]-[A-Za-z0-9-]{20,})/g,
      ),
    },
    { id: "eval", count: count(/\beval\s*\(|new Function\s*\(/g) },
    { id: "docwrite", count: count(/document\.write\s*\(/g) },
    { id: "http", count: count(/\b(?:src|href|action)=["']http:\/\//gi) },
    { id: "blank", count: count(/target=["']_blank["'](?![^>]*rel=["'][^"']*noopener)/gi) },
    {
      id: "innerhtml",
      count: count(/\.innerHTML\s*\+?=\s*[^"'`;]*\b(?:value|input|prompt|location)\b/g),
    },
  ];
  return issues.filter((i) => i.count > 0);
}

export type Seo = {
  title: string | null;
  description: string | null;
  ogTitle: string | null;
  ogImage: string | null;
  lang: string | null;
  icon: boolean;
};

const metaContent = (code: string, attr: "name" | "property", key: string) => {
  const re = new RegExp(
    `<meta[^>]+${attr}=["']${key}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*${attr}=["']${key}["']`,
    "i",
  );
  const m = code.match(re);
  return m ? (m[1] ?? m[2] ?? "").trim() || null : null;
};

export function readSeo(code: string): Seo {
  const head = code.slice(0, 30_000);
  return {
    title: head.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() || null,
    description: metaContent(head, "name", "description"),
    ogTitle: metaContent(head, "property", "og:title"),
    ogImage: metaContent(head, "property", "og:image"),
    lang: head.match(/<html[^>]+lang=["']([^"']+)["']/i)?.[1] ?? null,
    icon: /<link[^>]+rel=["'][^"']*icon/i.test(head),
  };
}

export type CodeStats = {
  bytes: number;
  lines: number;
  dataUrls: number;
  dataUrlBytes: number;
  hosts: string[];
};

export function codeStats(code: string): CodeStats {
  const dataUrls = code.match(/data:[a-z]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+/gi) ?? [];
  const hosts = new Set<string>();
  for (const m of code.matchAll(/\b(?:src|href)=["'](https?:\/\/[^"'/]+)/gi)) {
    try {
      hosts.add(new URL(m[1]).host);
    } catch {
      /* ignore */
    }
  }
  for (const m of code.matchAll(/url\(["']?(https?:\/\/[^"')/]+)/gi)) {
    try {
      hosts.add(new URL(m[1]).host);
    } catch {
      /* ignore */
    }
  }
  return {
    bytes: new TextEncoder().encode(code).length,
    lines: code.split("\n").length,
    dataUrls: dataUrls.length,
    dataUrlBytes: dataUrls.reduce((n, d) => n + Math.round(d.length * 0.75), 0),
    hosts: [...hosts].sort(),
  };
}

export const formatBytes = (n: number) =>
  n < 1024
    ? `${n} B`
    : n < 1024 * 1024
      ? `${(n / 1024).toFixed(1)} KB`
      : `${(n / 1024 / 1024).toFixed(2)} MB`;
