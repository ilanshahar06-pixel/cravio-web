import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

type Req = { message: string; resolve: (ok: boolean) => void };
let push: ((r: Req) => void) | null = null;

/** Cravio-styled replacement for window.confirm. */
export function cravioConfirm(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!push) return resolve(false);
    push({ message, resolve });
  });
}

export function ConfirmHost() {
  const { t } = useI18n();
  const [req, setReq] = useState<Req | null>(null);
  useEffect(() => { push = setReq; return () => { push = null; }; }, []);
  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  if (!req) return null;
  const close = (ok: boolean) => { req.resolve(ok); setReq(null); };
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/60 p-4 backdrop-blur-sm animate-in fade-in" onClick={() => close(false)}>
      <div role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-primary/30 bg-card/90 p-5 text-card-foreground shadow-2xl backdrop-blur-xl animate-in zoom-in-95">
        <div className="mb-3 flex items-center gap-2 text-lg font-semibold"><span className="text-primary">⚡</span> Cravio</div>
        <p className="mb-5 text-sm text-muted-foreground">{req.message}</p>
        <div className="flex justify-end gap-2">
          <button onClick={() => close(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">{t("ביטול")}</button>
          <button autoFocus onClick={() => close(true)} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">{t("אישור")}</button>
        </div>
      </div>
    </div>
  );
}
