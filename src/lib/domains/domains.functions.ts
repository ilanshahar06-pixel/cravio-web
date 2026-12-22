import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { VERIFY_LABEL, dnsRecordsFor, evaluateDns, isApex, normalizeDomain, type DnsAnswers } from "./domains";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
const missing = (e: { message?: string } | null) => !!e && /creation_domains|does not exist|schema cache/i.test(e.message ?? "");

async function ownPublished(projectId: string, userId: string) {
  const { data } = await (await db()).from("projects").select("id, owner_id, is_published, publish_slug").eq("id", projectId).maybeSingle();
  return data && data.owner_id === userId ? data : null;
}

/** The creation's domain and the records to add; null before the update. */
export const getCreationDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!(await ownPublished(data.projectId, context.userId))) throw new Error("not found");
    const { data: row, error } = await (await db()).from("creation_domains").select("domain, token, verified_at").eq("project_id", data.projectId).maybeSingle();
    if (error) return missing(error) ? { notReady: true as const } : { domain: null };
    return row ? { domain: row.domain as string, verified: !!row.verified_at, records: dnsRecordsFor(row.domain, row.token) } : { domain: null };
  });

export const setCreationDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), domain: z.string().max(300).nullable() }).parse(d))
  .handler(async ({ data, context }) => {
    const p = await ownPublished(data.projectId, context.userId);
    if (!p) throw new Error("not found");
    const d = await db();
    if (data.domain === null) {
      await d.from("creation_domains").delete().eq("project_id", data.projectId).eq("owner_id", context.userId);
      return { domain: null };
    }
    if (!p.is_published) throw new Error("PUBLISH_FIRST");
    const domain = normalizeDomain(data.domain);
    if (!domain) throw new Error("INVALID");
    const { data: other, error: e0 } = await d.from("creation_domains").select("project_id").eq("domain", domain).maybeSingle();
    if (e0) throw new Error(missing(e0) ? "NOT_READY" : e0.message);
    if (other && other.project_id !== data.projectId) throw new Error("TAKEN");
    const token = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await d.from("creation_domains").delete().eq("project_id", data.projectId);
    const { error } = await d.from("creation_domains").insert({ domain, project_id: data.projectId, owner_id: context.userId, token });
    if (error) throw new Error(error.message);
    return { domain, verified: false, records: dnsRecordsFor(domain, token) };
  });

async function resolve(name: string, type: "CNAME" | "A" | "TXT"): Promise<string[]> {
  try {
    const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: "application/dns-json" } });
    const j = (await r.json()) as { Answer?: { type: number; data: string }[] };
    const code = type === "CNAME" ? 5 : type === "A" ? 1 : 16;
    return (j.Answer ?? []).filter((a) => a.type === code).map((a) => a.data);
  } catch {
    return [];
  }
}

/** "Check connection": looks the records up over DNS-over-HTTPS and marks the domain verified. */
export const checkCreationDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!(await ownPublished(data.projectId, context.userId))) throw new Error("not found");
    const d = await db();
    const { data: row } = await d.from("creation_domains").select("domain, token").eq("project_id", data.projectId).maybeSingle();
    if (!row) throw new Error("no domain");
    const domain = row.domain as string;
    const apex = isApex(domain);
    const verifyName = `${VERIFY_LABEL}.${domain}`;
    const ans: DnsAnswers = {
      cname: apex ? [] : await resolve(domain, "CNAME"),
      a: await resolve(domain, "A"),
      txt: await resolve(verifyName, "TXT"),
    };
    const result = evaluateDns(domain, row.token, ans);
    if (result.ok) await d.from("creation_domains").update({ verified_at: new Date().toISOString() }).eq("domain", domain);
    return result;
  });

/** On a custom domain's home page: the creation it opens, if verified. */
export const slugForHost = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const host = normalizeDomain(getRequest().headers.get("x-forwarded-host") ?? getRequest().headers.get("host") ?? "");
    if (!host) return null;
    const d = await db();
    const { data: row } = await d.from("creation_domains").select("project_id, verified_at").eq("domain", host).maybeSingle();
    if (!row?.verified_at) return null;
    const { data: p } = await d.from("projects").select("publish_slug, is_published").eq("id", row.project_id).maybeSingle();
    return p?.is_published && p.publish_slug ? (p.publish_slug as string) : null;
  } catch {
    return null;
  }
});
