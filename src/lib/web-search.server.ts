// Web search providers for the Advisor. With TAVILY_API_KEY or BRAVE_SEARCH_API_KEY set on the server it
// searches the whole web; without keys it falls back to Wikipedia's open search, so it never just breaks.
import { cleanResults, MAX_WEB_RESULTS, type WebProvider, type WebResult } from "./web-search";
import { isLang } from "@/lib/langs";

/** A search that hasn't answered in 3s is skipped; the answer goes on without it. */
const TIMEOUT_MS = 3000;

async function getJson(url: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`search ${res.status}`);
  return res.json();
}

async function tavily(q: string, key: string): Promise<WebResult[]> {
  const j = await getJson("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ query: q, max_results: MAX_WEB_RESULTS, search_depth: "basic", include_answer: false }),
  });
  return cleanResults((j.results ?? []).map((r: any) => ({ title: r.title, url: r.url, snippet: r.content, date: r.published_date })));
}

async function brave(q: string, key: string): Promise<WebResult[]> {
  const j = await getJson(`https://api.search.brave.com/res/v1/web/search?count=${MAX_WEB_RESULTS}&q=${encodeURIComponent(q)}`, {
    headers: { Accept: "application/json", "X-Subscription-Token": key },
  });
  return cleanResults((j.web?.results ?? []).map((r: any) => ({ title: r.title, url: r.url, snippet: r.description, date: r.age })));
}

async function wikipedia(q: string, lang: string): Promise<WebResult[]> {
  // Wikipedia's subdomain for the language (Western Punjabi is "pnb", Cantonese "zh-yue").
  const wiki = lang === "pa-PK" ? "pnb" : lang === "yue" ? "zh-yue" : isLang(lang) ? lang : "en";
  const j = await getJson(
    `https://${wiki}.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=${MAX_WEB_RESULTS}&srsearch=${encodeURIComponent(q)}`,
    { headers: { "User-Agent": "CravioAdvisor/1.0" } },
  );
  return cleanResults((j.query?.search ?? []).map((r: any) => ({
    title: r.title,
    url: `https://${wiki}.wikipedia.org/wiki/${encodeURIComponent(String(r.title).replace(/ /g, "_"))}`,
    snippet: r.snippet,
    date: typeof r.timestamp === "string" ? r.timestamp.slice(0, 10) : undefined,
  })));
}

/** Searches with the best provider configured; any failure falls through to the next. */
export async function webSearch(q: string, lang: string): Promise<{ results: WebResult[]; provider: WebProvider | null }> {
  if (!q) return { results: [], provider: null };
  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  const braveKey = process.env.BRAVE_SEARCH_API_KEY?.trim();
  const tries: [WebProvider, () => Promise<WebResult[]>][] = [];
  if (tavilyKey) tries.push(["tavily", () => tavily(q, tavilyKey)]);
  if (braveKey) tries.push(["brave", () => brave(q, braveKey)]);
  tries.push(["wikipedia", () => wikipedia(q, lang)]);
  for (const [provider, run] of tries) {
    try {
      const results = await run();
      if (results.length) return { results, provider };
    } catch {
      // Next provider.
    }
  }
  return { results: [], provider: null };
}
