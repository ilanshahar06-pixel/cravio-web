import { useRef, useState } from "react";
import { toast } from "sonner";

export type Attachment = { name: string; mime: string; dataUrl: string };

async function fileToDataUrl(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(f);
  });
}

export function PromptBar({
  onSubmit,
  loading,
  placeholder = "מה בא לך ליצור? למשל: משחק סנייק צבעוני עם ניקוד…",
}: {
  onSubmit: (prompt: string, atts: Attachment[]) => Promise<void> | void;
  loading?: boolean;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [atts, setAtts] = useState<Attachment[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const next: Attachment[] = [...atts];
    for (const f of Array.from(files).slice(0, 6 - atts.length)) {
      if (f.size > 4 * 1024 * 1024) { toast.error(`${f.name}: קובץ גדול מדי (עד 4MB)`); continue; }
      const dataUrl = await fileToDataUrl(f);
      next.push({ name: f.name, mime: f.type || "application/octet-stream", dataUrl });
    }
    setAtts(next);
  }

  async function submit() {
    const v = value.trim();
    if (!v || loading) return;
    const currentAtts = atts;
    setValue(""); setAtts([]);
    await onSubmit(v, currentAtts);
  }


  return (
    <div
      className={`relative rounded-3xl border-2 border-foreground/80 bg-white p-3 transition ${focused ? "animate-glow-pulse" : "shadow-[6px_6px_0_0_rgba(34,20,60,.9)]"}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
    >
      {atts.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {atts.map((a, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg bg-cream px-2 py-1 text-xs">
              {a.mime.startsWith("image/") ? "🖼" : "📄"} {a.name}
              <button onClick={() => setAtts(atts.filter((_, j) => j !== i))} className="text-destructive">✕</button>
            </div>
          ))}
        </div>
      )}
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
        placeholder={placeholder}
        rows={3}
        className="w-full resize-none rounded-2xl bg-transparent px-3 py-2 text-base outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center justify-between px-2 pt-1">
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-xl border-2 border-foreground/70 bg-cream px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
            type="button"
          >📎 קבצים</button>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => handleFiles(e.target.files)}
            accept="image/*,.txt,.md,.json,.csv,.html,.css,.js,.ts,.tsx" />
          <span className="hidden text-xs text-muted-foreground md:inline">Ctrl+Enter לשליחה</span>
        </div>
        <button
          onClick={submit}
          disabled={loading || (!loading && !value.trim())}
          className="btn-toy animate-gradient text-white min-w-[120px]"
          style={{ background: "var(--gradient-primary)" }}
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              יוצר…
            </span>
          ) : (
            <>✨ צור</>
          )}
        </button>

      </div>
    </div>
  );
}
