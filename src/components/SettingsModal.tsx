import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Download, ExternalLink, Globe, KeyRound, LoaderCircle, LockKeyhole, Settings, Smartphone, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { getMyCredits } from "@/lib/credits.functions";
import { authorizeProjectExport } from "@/lib/projects.functions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { ProDialog } from "@/components/BudgetPanel";
import { systemSoundsEnabled, setSystemSounds, playSystemSound } from "@/lib/sound";
import { downloadProjectZip } from "@/lib/project-export";

type ExportProject = { name: string; code: string };

export function SettingsButton({ project }: { project?: ExportProject }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <>
    <Button variant="secondary" size="icon" onClick={() => setOpen(true)} aria-label={t("הגדרות")} title={t("הגדרות")}><Settings /></Button>
    <SettingsDialog open={open} onOpenChange={setOpen} {...(project ? { project } : {})} />
  </>;
}

export function SettingsDialog({ open, onOpenChange, project }: { open: boolean; onOpenChange: (open: boolean) => void; project?: ExportProject }) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    {open && <SettingsContent {...(project ? { project } : {})} />}
  </Dialog>;
}

function SettingsContent({ project }: { project?: ExportProject }) {
  const { t, dir, locale } = useI18n();
  const qc = useQueryClient();
  const creditsFn = useServerFn(getMyCredits);
  const authorizeExportFn = useServerFn(authorizeProjectExport);
  const [email, setEmail] = useState("");
  const [sounds, setSounds] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  useEffect(() => {
    let mounted = true;
    void supabase.auth.getUser().then(({ data }) => { if (mounted) setEmail(data.user?.email ?? ""); });
    setSounds(systemSoundsEnabled());
    return () => { mounted = false; };
  }, []);
  const { data: credits, isPending, isError, refetch } = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn(), enabled: !!email, staleTime: 10_000 });
  const isPro = credits?.isPro === true;

  async function download() {
    if (!project || !isPro || downloading) return;
    setDownloading(true);
    try {
      // The server confirms the Pro plan; the button state alone is not trusted.
      await authorizeExportFn();
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : t("לא ניתן להכין את ההורדה"));
      setDownloading(false);
      return;
    }
    try {
      downloadProjectZip(project.name, project.code, isPro);
      toast.success(t("ההורדה מוכנה"));
    } catch { toast.error(t("לא ניתן להכין את ההורדה")); }
    finally { setDownloading(false); }
  }

  return <DialogContent dir={dir} className="max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-lg border-primary/30 bg-popover p-5 neon" aria-describedby={undefined}>
    <DialogHeader><DialogTitle className="flex items-center gap-2 text-xl tracking-normal"><Settings className="h-5 w-5 text-primary" />{t("הגדרות")}</DialogTitle></DialogHeader>
    <section className="space-y-3 border-b border-border pb-4">
      <h3 className="text-sm text-muted-foreground">{t("חשבון")}</h3>
      <p dir="ltr" className="break-all text-sm">{email || "—"}</p>
      {isError ? <div role="alert" className="space-y-2 text-sm text-destructive">{t("לא ניתן לטעון את מצב המנוי")}<Button variant="outline" size="sm" onClick={() => void refetch()}>{t("נסה שוב")}</Button></div> : isPending ? <LoaderCircle aria-label={t("טוען…")} className="h-5 w-5 animate-spin text-muted-foreground" /> : <>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-medium"><Crown className={isPro ? "text-accent" : "text-muted-foreground"} size={18} />{isPro ? "Cravio Pro" : t("מסלול חינמי")}</span>
          {!isPro && <Button size="sm" onClick={() => setUpgradeOpen(true)}>{t("שדרוג לפרו")}</Button>}
        </div>
        <div className="flex items-center justify-between gap-3 text-sm"><span className="text-muted-foreground">{t("קרדיטים היום")}</span><span className="font-semibold tabular-nums">{isPro ? t("ללא הגבלה") : `${credits?.remaining ?? 0} / ${credits?.limit ?? 4}`}</span></div>
        {credits?.proUntil && isPro && <p className="text-xs text-muted-foreground">{new Date(credits.proUntil).toLocaleDateString(locale)}</p>}
      </>}
    </section>
    <section className="flex items-center justify-between gap-3 border-b border-border pb-4"><h3 className="flex items-center gap-2 text-sm"><Globe size={18} className="text-accent" />{t("שפה")}</h3><LanguageSwitcher /></section>
    <section className="flex items-center justify-between gap-3 border-b border-border pb-4"><label htmlFor="system-sounds" className="flex items-center gap-2 text-sm">{sounds ? <Volume2 size={18} className="text-accent" /> : <VolumeX size={18} className="text-muted-foreground" />}{t("צלילי מערכת")}</label><Switch id="system-sounds" dir="ltr" checked={sounds} onCheckedChange={(enabled) => { setSounds(enabled); setSystemSounds(enabled); if (enabled) playSystemSound("send"); }} /></section>
    <section className="space-y-2 border-b border-border pb-4">
      <h3 className="flex items-center gap-2 text-sm"><KeyRound size={18} className="text-accent" />{t("מפתח Gemini אישי")}</h3>
      <p className="text-xs text-muted-foreground">{t("טרם חוברה שמירה מאובטחת למפתח אישי")}</p>
      <Button asChild variant="link" className="h-auto px-0 text-xs"><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio<ExternalLink /></a></Button>
    </section>
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm"><Download size={18} className="text-accent" />{t("ייצוא היצירה")}<span className="ms-auto text-xs text-primary">PRO</span></h3>
      {!project && <p className="text-xs text-muted-foreground">{t("פתח יצירה כדי לייצא אותה")}</p>}
      {project && !project.code && <p className="text-xs text-muted-foreground">{t("אין עדיין קוד לייצוא")}</p>}
      {project && !isPro && <p className="text-xs text-muted-foreground">{t("הורדה זמינה למנויי פרו")}</p>}
      <Button variant="secondary" className="w-full" disabled={!project?.code || !isPro || downloading} onClick={download}>{downloading ? <LoaderCircle className="animate-spin" /> : isPro ? <Download /> : <LockKeyhole />}{t("הורדת ZIP")}</Button>
      <Button variant="outline" className="w-full" disabled title={t("התקנת היצירה עדיין אינה זמינה")}><Smartphone />{t("התקנה בטלפון")}</Button>
      <p className="text-xs text-muted-foreground">{t("התקנת היצירה עדיין אינה זמינה")}</p>
    </section>
    {upgradeOpen && <ProDialog onClose={() => setUpgradeOpen(false)} onUpgraded={() => { void qc.invalidateQueries({ queryKey: ["my-credits"] }); }} />}
  </DialogContent>;
}
