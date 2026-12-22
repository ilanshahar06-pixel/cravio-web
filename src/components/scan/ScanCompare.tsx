import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Columns2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { scanCopy } from "@/lib/scan/scan";

const key = (projectId: string) => `cravio-scan:${projectId}`;
const EVENT = "cravio:scan-saved";

/** Keeps the scanned picture for this creation (on this device), for the before/after view. */
export function saveScanImage(projectId: string, dataUrl: string) {
  try {
    sessionStorage.setItem(key(projectId), dataUrl);
  } catch {
    /* too big for storage: the view still opens in this visit */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { projectId, dataUrl } }));
}

/** "Before / After": the original sketch or screenshot beside the live app, after a scan. */
export function ScanCompare({ projectId, code }: { projectId: string; code: string }) {
  const { lang, dir } = useI18n();
  const sc = scanCopy(lang);
  const [image, setImage] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setImage(sessionStorage.getItem(key(projectId)));
    } catch {
      setImage(null);
    }
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ projectId: string; dataUrl: string }>).detail;
      if (d.projectId === projectId) setImage(d.dataUrl);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [projectId]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (!image) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="absolute bottom-3 start-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/50 bg-[#0b0716]/80 py-1 pe-3 ps-1 text-xs font-semibold text-white shadow-[0_0_16px_-2px_rgba(217,70,239,.7)] backdrop-blur-xl">
        <img src={image} alt="" className="h-7 w-7 rounded-full object-cover" />
        <Columns2 size={14} className="text-fuchsia-200" /> {sc.compare}
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[95] flex flex-col bg-[#07040f]/95 p-3 text-white backdrop-blur-xl" dir={dir} role="dialog" aria-modal="true" aria-label={sc.compare}>
          <div className="mb-2 flex items-center gap-2">
            <Columns2 size={18} className="text-fuchsia-300" />
            <h2 className="flex-1 font-display text-lg font-bold">{sc.compare}</h2>
            <button onClick={() => setOpen(false)} aria-label={sc.close} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><X size={18} /></button>
          </div>
          <div className="grid min-h-0 flex-1 grid-rows-2 gap-3 md:grid-cols-2 md:grid-rows-1">
            <figure className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-black">
              <figcaption className="border-b border-white/10 px-3 py-1.5 text-xs font-semibold text-white/60">{sc.before}</figcaption>
              <img src={image} alt={sc.before} className="min-h-0 flex-1 object-contain" />
            </figure>
            <figure className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-cyan-300/30 bg-black shadow-[0_0_30px_-8px_rgba(34,211,238,.6)]">
              <figcaption className="border-b border-white/10 px-3 py-1.5 text-xs font-semibold text-cyan-200">{sc.after}</figcaption>
              <iframe title={sc.after} srcDoc={code} sandbox="allow-scripts allow-forms allow-modals" className="min-h-0 w-full flex-1 border-0 bg-white" />
            </figure>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
