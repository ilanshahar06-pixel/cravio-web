// Drag files anywhere over the screen and a full overlay says "drop to attach", like a chat app.
// One listener on the window serves every screen; the topmost enabled composer receives the files.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FileText, Image as ImageIcon, Table } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { createDragDepth, createDropRegistry, dragHasFiles } from "@/lib/file-drop";

export const DROP_COPY = localized({
  he: { title: "הוסף קבצים להודעה", sub: "שחרר כאן כדי לצרף אותם להודעה הבאה" },
  en: { title: "Add files to your message", sub: "Drop files here to include them in your next message" },
  ar: { title: "أضف ملفات إلى رسالتك", sub: "أفلت الملفات هنا لإرفاقها برسالتك التالية" },
  ru: { title: "Добавьте файлы к сообщению", sub: "Перетащите файлы сюда, чтобы прикрепить их к следующему сообщению" },
  es: { title: "Añade archivos a tu mensaje", sub: "Suelta los archivos aquí para incluirlos en tu próximo mensaje" },
});

const registry = createDropRegistry();
const listeners = new Set<(on: boolean) => void>();
let installed = false;

function install() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const depth = createDragDepth();
  const show = (on: boolean) => listeners.forEach((l) => l(on));
  window.addEventListener("dragenter", (e) => {
    if (!dragHasFiles(e.dataTransfer?.types) || !registry.active()) return;
    e.preventDefault();
    if (depth.enter()) show(true);
  });
  window.addEventListener("dragover", (e) => {
    if (!dragHasFiles(e.dataTransfer?.types) || !registry.active()) return;
    // Without this the browser would open the file in the tab.
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  });
  window.addEventListener("dragleave", (e) => {
    if (!dragHasFiles(e.dataTransfer?.types)) return;
    if (!depth.leave()) show(false);
  });
  window.addEventListener("drop", (e) => {
    depth.reset();
    show(false);
    // A screen that handled the drop itself (e.g. a drop zone of its own) keeps it.
    if (e.defaultPrevented) return;
    const target = registry.active();
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (!target || files.length === 0) return;
    e.preventDefault();
    target.onFiles(files);
  });
  // A drag that ends outside the window (Esc, dropped on the desktop) never fires drop here.
  window.addEventListener("dragend", () => {
    depth.reset();
    show(false);
  });
}

/**
 * Lets files dropped anywhere on the window reach this composer while `enabled` (e.g. signed in,
 * not busy). Returns whether a file drag is over the window, for the overlay.
 */
export function useWindowFileDrop(onFiles: (files: File[]) => void, enabled = true): boolean {
  const [over, setOver] = useState(false);
  const cb = useRef(onFiles);
  const on = useRef(enabled);
  cb.current = onFiles;
  on.current = enabled;
  useEffect(() => {
    install();
    const off = registry.add(() => on.current, (f) => cb.current(f));
    listeners.add(setOver);
    return () => {
      off();
      listeners.delete(setOver);
    };
  }, []);
  return over && enabled;
}

/** The full-screen "drop here" layer. It never takes clicks, so a cancelled drag leaves nothing behind. */
export function DropOverlay({ show }: { show: boolean }) {
  const { lang, dir } = useI18n();
  const c = DROP_COPY[lang];
  if (!show || typeof document === "undefined") return null;
  return createPortal(
    <div
      dir={dir}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[120] grid place-items-center bg-background/70 p-6 backdrop-blur-md animate-in fade-in-0 duration-150"
    >
      <div className="flex max-w-sm flex-col items-center rounded-3xl border-2 border-dashed border-primary/50 bg-card/80 px-10 py-9 text-center shadow-[0_0_60px_-10px_rgba(168,85,247,.55)]">
        <div className="flex items-end gap-2 text-primary" aria-hidden>
          <ImageIcon className="h-7 w-7 -rotate-12" />
          <FileText className="h-9 w-9" />
          <Table className="h-7 w-7 rotate-12" />
        </div>
        <p className="mt-4 font-display text-lg font-bold text-foreground">{c.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{c.sub}</p>
      </div>
    </div>,
    document.body,
  );
}
