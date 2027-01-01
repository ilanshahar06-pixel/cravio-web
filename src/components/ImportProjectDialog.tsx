import { useRef, useState } from "react";
import { FileCode2, FolderArchive, Loader2, Upload } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { importProject } from "@/lib/project-import.functions";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { useI18n } from "@/lib/i18n";
import { canUseFeature, featureProMark } from "@/lib/pro-gating";
import { IMPORT_COPY, importHtml, importZipEntries, MAX_IMPORT_FILE_BYTES, type ImportResult } from "@/lib/project-import";
import { GlassSheet, ProMark } from "@/components/GlassSheet";

/** Import an HTML file (free) or a ZIP project (Pro) as a new creation. */
export function ImportProjectDialog({ open, onClose, isPro }: { open: boolean; onClose: () => void; isPro: boolean }) {
  const { lang, dir } = useI18n();
  const c = IMPORT_COPY[lang] ?? IMPORT_COPY.en;
  const createFn = useServerFn(importProject);
  const navigate = useNavigate();
  const htmlRef = useRef<HTMLInputElement>(null);
  const zipRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"html" | "zip" | null>(null);

  async function finish(res: ImportResult, kind: "html" | "zip") {
    if (!res.ok) {
      toast.error(c.errors[res.error]);
      return;
    }
    const row = await createFn({ data: { name: res.name, code: res.code, kind } });
    toast.success(c.done);
    onClose();
    navigate({ to: "/build/$projectId", params: { projectId: row.id } });
  }

  async function onFile(kind: "html" | "zip", file: File | undefined) {
    if (!file) return;
    if (kind === "zip" && !canUseFeature("zipImport", isPro)) {
      onClose();
      openCreditPlans({ mode: "plans" });
      return;
    }
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      toast.error(c.errors.tooBig);
      return;
    }
    setBusy(kind);
    try {
      if (kind === "html") await finish(importHtml(file.name, await file.text()), "html");
      else {
        const { unzipSync } = await import("fflate");
        await finish(importZipEntries(file.name, unzipSync(new Uint8Array(await file.arrayBuffer()))), "zip");
      }
    } catch {
      toast.error(c.errors.failed);
    } finally {
      setBusy(null);
      if (htmlRef.current) htmlRef.current.value = "";
      if (zipRef.current) zipRef.current.value = "";
    }
  }

  const option = (kind: "html" | "zip", Icon: typeof FileCode2, title: string, hint: string, pro: boolean) => (
    <button
      type="button"
      disabled={!!busy}
      onClick={() => {
        if (kind === "zip" && !canUseFeature("zipImport", isPro)) {
          onClose();
          openCreditPlans({ mode: "plans" });
          return;
        }
        (kind === "html" ? htmlRef : zipRef).current?.click();
      }}
      className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-start transition hover:border-purple-400/40 hover:bg-white/[0.08] disabled:opacity-60"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-600/35 to-cyan-500/25">
        {busy === kind ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5 text-cyan-200" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-bold">{title} {pro && <ProMark />}</span>
        <span className="block text-xs text-white/55">{busy === kind ? c.working : hint}</span>
      </span>
    </button>
  );

  return (
    <GlassSheet open={open} onClose={onClose} dir={dir} title={c.title} icon={<Upload className="h-5 w-5 text-cyan-300" />} closeLabel="close">
      <p className="text-sm text-white/65">{c.sub}</p>
      {option("html", FileCode2, c.html, c.htmlHint, false)}
      {option("zip", FolderArchive, c.zip, c.zipHint, featureProMark("zipImport", isPro))}
      <input ref={htmlRef} type="file" accept=".html,.htm,text/html" hidden onChange={(e) => void onFile("html", e.target.files?.[0])} />
      <input ref={zipRef} type="file" accept=".zip,application/zip" hidden onChange={(e) => void onFile("zip", e.target.files?.[0])} />
    </GlassSheet>
  );
}
