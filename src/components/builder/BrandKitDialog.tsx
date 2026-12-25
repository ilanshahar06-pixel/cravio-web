import { useState } from "react";
import { Check, Loader2, Palette } from "lucide-react";
import { toast } from "sonner";
import type { Lang } from "@/lib/i18n";
import { applyBrandKit, BRAND_KIT, BRAND_KIT_COPY, BRAND_KITS, currentBrandKit, type BrandKitId } from "@/lib/brand-kit";
import { GlassSheet } from "@/components/GlassSheet";

/** Brand Kit (Pro): pick one of five coordinated looks, or go back to the original. */
export function BrandKitDialog({ open, onClose, lang, dir, code, onSave }: {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  dir: "rtl" | "ltr";
  code: string;
  /** Saves the restyled code (a new version, so it can be undone in the Time Machine). */
  onSave: (code: string) => Promise<unknown>;
}) {
  const c = BRAND_KIT_COPY[lang] ?? BRAND_KIT_COPY.en;
  const now = currentBrandKit(code);
  const [busy, setBusy] = useState<BrandKitId | "original" | null>(null);

  async function pick(id: BrandKitId | null) {
    if (busy || id === now) return;
    setBusy(id ?? "original");
    try {
      await onSave(applyBrandKit(code, id));
      toast.success(id ? `${c.applied} · ${c.names[id]}` : c.original);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <GlassSheet open={open} onClose={onClose} dir={dir} title={c.title} icon={<Palette className="h-5 w-5 text-fuchsia-300" />} closeLabel="close">
      <p className="text-sm text-white/65">{c.sub}</p>
      <div role="radiogroup" aria-label={c.title} className="grid grid-cols-2 gap-2">
        {BRAND_KITS.map((id) => {
          const k = BRAND_KIT[id];
          return (
            <button key={id} type="button" role="radio" aria-checked={now === id} disabled={!!busy} onClick={() => void pick(id)}
              className={`relative overflow-hidden rounded-2xl border p-3 text-start transition disabled:opacity-60 ${now === id ? "border-cyan-300/70 ring-1 ring-cyan-300/50" : "border-white/10 hover:border-white/30"}`}
              style={{ background: k.bg, color: k.text, fontFamily: k.font }}>
              <span className="flex items-center justify-between text-sm font-bold">
                {c.names[id]}
                {busy === id ? <Loader2 className="h-4 w-4 animate-spin" /> : now === id ? <Check className="h-4 w-4" /> : null}
              </span>
              <span className="mt-2 flex gap-1.5" aria-hidden>
                {[k.accent, k.accent2, k.surface].map((col) => (
                  <span key={col} className="h-5 w-5 border border-black/10" style={{ background: col, borderRadius: k.radius === "0px" ? 0 : 999 }} />
                ))}
              </span>
              <span className="mt-2 inline-block px-2 py-0.5 text-[11px] font-semibold" style={{ background: k.accent, color: id === "minimal" || id === "luxury" ? k.bg : "#fff", borderRadius: k.radius, boxShadow: k.glow }}>Aa</span>
            </button>
          );
        })}
        <button type="button" role="radio" aria-checked={now === null} disabled={!!busy} onClick={() => void pick(null)}
          className={`flex items-center justify-between rounded-2xl border border-dashed p-3 text-sm font-bold transition disabled:opacity-60 ${now === null ? "border-cyan-300/70 text-white" : "border-white/20 text-white/70 hover:text-white"}`}>
          {c.original}
          {busy === "original" ? <Loader2 className="h-4 w-4 animate-spin" /> : now === null ? <Check className="h-4 w-4" /> : null}
        </button>
      </div>
    </GlassSheet>
  );
}
