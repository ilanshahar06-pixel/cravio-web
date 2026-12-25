import type { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

/** The dark glass bottom sheet (centered on larger screens) used by the small tool windows. */
export function GlassSheet({ open, onClose, dir, title, icon, closeLabel, children }: {
  open: boolean;
  onClose: () => void;
  dir: "rtl" | "ltr";
  title: string;
  icon?: ReactNode;
  closeLabel: string;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          dir={dir}
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[101] mx-auto flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-3xl border border-white/10 bg-[#100a1e]/95 p-4 text-white shadow-[0_0_60px_-10px_rgba(168,85,247,.55)] outline-none backdrop-blur-2xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-3">
            <DialogPrimitive.Title className="flex min-w-0 items-center gap-2 font-display text-lg">
              {icon}
              <span className="truncate">{title}</span>
            </DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label={closeLabel} className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-white/10">
              <X size={18} />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** A small "Pro" mark for non-Pro people (Pro people never see it). */
export function ProMark() {
  return <span className="rounded-full border border-amber-300/50 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">PRO</span>;
}
