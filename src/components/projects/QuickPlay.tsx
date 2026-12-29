import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Pencil, X } from "lucide-react";

/** Runs one of your own creations full screen, right from "My creations" (sandboxed, no same-origin). */
export function QuickPlay({ name, code, onClose, onEdit, labels, dir }: {
  name: string;
  code: string;
  onClose: () => void;
  onEdit: () => void;
  labels: { close: string; edit: string };
  dir: "rtl" | "ltr";
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div dir={dir} role="dialog" aria-modal="true" aria-label={name} className="fixed inset-0 z-[80] flex flex-col bg-background">
      <div className="flex items-center gap-2 border-b border-border bg-card/80 px-3 py-2 backdrop-blur" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <button type="button" onClick={onClose} aria-label={labels.close} title={labels.close} className="grid h-9 w-9 place-items-center rounded-full text-foreground/80 hover:bg-foreground/10">
          <X className="h-5 w-5" />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-sm font-bold text-foreground" dir="auto">{name}</h2>
        <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground/85 hover:bg-foreground/10">
          <Pencil className="h-3.5 w-3.5" /> {labels.edit}
        </button>
      </div>
      <iframe
        title={name}
        srcDoc={code}
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock"
        allow="autoplay; fullscreen; gamepad"
        className="min-h-0 w-full flex-1 border-0 bg-[#090514]"
      />
    </div>,
    document.body,
  );
}
