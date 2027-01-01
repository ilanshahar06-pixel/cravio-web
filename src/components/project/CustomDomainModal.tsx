import { useState } from "react";
import { useEscape } from "@/hooks/useEscape";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Globe, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { domainCopy, type DomainCheck } from "@/lib/domains/domains";
import { checkCreationDomain, getCreationDomain, setCreationDomain } from "@/lib/domains/domains.functions";

/** Connect your own domain to a published creation: save it, add the DNS records, check. */
export function CustomDomainModal({ onClose, projectId, published = true }: { onClose: () => void; projectId?: string; published?: boolean }) {
  useEscape(true, onClose);
  const { lang, dir } = useI18n();
  const dc = domainCopy(lang);
  const qc = useQueryClient();
  const getFn = useServerFn(getCreationDomain);
  const setFn = useServerFn(setCreationDomain);
  const checkFn = useServerFn(checkCreationDomain);
  const key = ["creation-domain", projectId];
  const current = useQuery({ queryKey: key, enabled: !!projectId && published, queryFn: () => getFn({ data: { projectId: projectId! } }) });
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<DomainCheck | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const errText = (e: Error) =>
    e.message === "INVALID" ? dc.invalid : e.message === "TAKEN" ? dc.taken : e.message === "PUBLISH_FIRST" ? dc.publishFirst : e.message === "NOT_READY" ? dc.notReady : e.message;
  const save = useMutation({
    mutationFn: (domain: string | null) => setFn({ data: { projectId: projectId!, domain } }),
    onSuccess: (r) => { qc.setQueryData(key, r); setResult(null); setDraft(""); },
    onError: (e: Error) => toast.error(errText(e)),
  });
  const check = useMutation({
    mutationFn: () => checkFn({ data: { projectId: projectId! } }),
    onSuccess: (r) => {
      setResult(r);
      if (r.ok) { toast.success(dc.ok); void qc.invalidateQueries({ queryKey: key }); }
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const copy = (v: string) => { void navigator.clipboard.writeText(v); setCopied(v); toast.success(dc.copied); setTimeout(() => setCopied(null), 1500); };
  const d = current.data && "domain" in current.data ? current.data : null;

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={dc.title} dir={dir} onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-purple-500/40 bg-[#0e0919]/95 p-5 text-white shadow-[0_0_40px_-8px_rgba(168,85,247,.55)]">
        <button onClick={onClose} aria-label="close" className="absolute end-3 top-3 rounded-full p-1.5 text-white/60 hover:bg-white/10"><X size={18} /></button>
        <h2 className="flex items-center gap-2 font-display text-xl"><Globe size={20} className="text-cyan-300" /> {dc.title}</h2>
        <p className="mt-1 text-sm text-white/60">{dc.sub}</p>

        {!projectId || !published ? (
          <p className="mt-5 rounded-xl border border-amber-300/30 bg-amber-400/10 p-3 text-sm text-amber-100">{dc.publishFirst}</p>
        ) : current.isPending ? (
          <div className="grid place-items-center py-8"><Loader2 className="animate-spin text-purple-700 dark:text-purple-300" /></div>
        ) : current.data && "notReady" in current.data ? (
          <p className="mt-5 text-sm text-amber-700 dark:text-amber-300">{dc.notReady}</p>
        ) : !d?.domain ? (
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) save.mutate(draft); }}>
            <input dir="ltr" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={dc.placeholder} autoComplete="off" spellCheck={false}
              className="min-w-0 flex-1 rounded-xl border border-purple/40 bg-black/30 px-3 py-2 font-mono text-sm outline-hidden focus:border-purple" />
            <button disabled={save.isPending || !draft.trim()} className="shrink-0 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-3 py-2 text-sm font-bold disabled:opacity-50">
              {save.isPending ? <Loader2 size={16} className="animate-spin" /> : dc.save}
            </button>
          </form>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/30 p-2 ps-3">
              <span dir="ltr" className="min-w-0 flex-1 truncate font-mono text-sm text-cyan-100">{d.domain}</span>
              {d.verified ? (
                <a href={`https://${d.domain}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-xs font-semibold text-emerald-200"><Check size={13} /> {dc.open} <ExternalLink size={12} /></a>
              ) : null}
              <button onClick={() => save.mutate(null)} aria-label={dc.remove} title={dc.remove} className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-rose-300"><Trash2 size={15} /></button>
            </div>
            <p className="mt-4 text-sm text-white/75">{dc.records}</p>
            <div dir="ltr" className="mt-2 overflow-hidden rounded-xl border border-white/10 bg-black/40 font-mono text-xs">
              <div className="grid grid-cols-[4rem_1fr_1.6fr_2rem] gap-2 border-b border-white/10 px-3 py-1.5 text-white/45"><span>TYPE</span><span>NAME</span><span>VALUE</span><span /></div>
              {"records" in d && d.records?.map((r) => (
                <div key={r.type} className="grid grid-cols-[4rem_1fr_1.6fr_2rem] items-center gap-2 px-3 py-2">
                  <span className="font-bold text-fuchsia-200">{r.type}</span>
                  <span className="break-all">{r.name}</span>
                  <span className="break-all text-cyan-300">{r.value}</span>
                  <button onClick={() => copy(r.value)} aria-label="copy" className="grid h-7 w-7 place-items-center rounded-md hover:bg-white/10">{copied === r.value ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}</button>
                </div>
              ))}
            </div>
            <button onClick={() => check.mutate()} disabled={check.isPending}
              className="upgrade-glow mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 py-2.5 text-sm font-bold shadow-[0_0_20px_rgba(168,85,247,.5)] disabled:opacity-60">
              {check.isPending ? <><Loader2 size={15} className="animate-spin" /> {dc.checking}</> : dc.check}
            </button>
            {(result || d.verified) && (
              <ul className="mt-3 space-y-1 text-sm" aria-live="polite">
                {result?.ok || d.verified ? (
                  <li className="font-semibold text-emerald-300 drop-shadow-[0_0_8px_rgba(52,211,153,.7)]">✓ {dc.ok}</li>
                ) : (
                  <>
                    {!result?.pointing && <li className="text-amber-700 dark:text-amber-300">✗ {dc.notPointing}</li>}
                    {!result?.verified && <li className="text-amber-700 dark:text-amber-300">✗ {dc.notVerified}</li>}
                    <li className="text-xs text-white/45">{dc.propagation}</li>
                  </>
                )}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
