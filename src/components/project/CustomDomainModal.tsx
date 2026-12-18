import { Globe, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { TOOLS_COPY } from "@/lib/tools/copy";

/** Custom domains are not connected yet: the CNAME steps so people can prepare. */
export function CustomDomainModal({ onClose }: { onClose: () => void }) {
  const { lang, dir } = useI18n();
  const c = TOOLS_COPY[lang];
  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={c.domainTitle}
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl border border-purple-500/40 bg-[#0e0919]/95 p-5 text-white shadow-[0_0_40px_-8px_rgba(168,85,247,.55)]"
      >
        <button
          onClick={onClose}
          aria-label={c.close}
          className="absolute end-3 top-3 rounded-full p-1.5 text-white/60 hover:bg-white/10"
        >
          <X size={18} />
        </button>
        <h2 className="flex items-center gap-2 font-display text-xl">
          <Globe size={20} className="text-cyan-300" /> {c.domainTitle}
          <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
            {c.domainSoon}
          </span>
        </h2>
        <ol className="mt-4 space-y-3">
          {c.domainSteps.map((s, i) => (
            <li key={s} className="flex gap-3 text-sm text-white/80">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-purple-600 text-xs font-bold">
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <div
          dir="ltr"
          className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-black/40 p-3 font-mono text-xs"
        >
          <span className="text-white/50">TYPE</span>
          <span className="text-white/50">NAME</span>
          <span className="text-white/50">VALUE</span>
          <span>CNAME</span>
          <span>app</span>
          <span className="break-all text-cyan-300">cravio-web.lovable.app</span>
        </div>
      </div>
    </div>
  );
}
