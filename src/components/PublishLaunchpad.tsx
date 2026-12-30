import { useEffect, useState } from "react";
import { SITE_ORIGIN } from "@/lib/share-page";
import { useEscape } from "@/hooks/useEscape";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showProMark } from "@/lib/pro-gating";
import { Globe, Lock, Unlock, Rocket, X, Crown, Sparkles, Upload, Loader2, ImagePlus, Play, Heart, ChevronDown } from "lucide-react";
import { SlidingPill } from "@/components/builder/SlidingPill";
import { supabase } from "@/integrations/supabase/client";
import { COVER_BUCKET, LAUNCH_COVER_TYPES, launchCoverProblem, parseCover } from "@/lib/covers";
import { launchCopy } from "@/lib/launch-copy";
import { MAX_TEASER_MEDIA_BYTES, TEASER_MEDIA_TYPES, fill, isTeaserMediaUrl, teaserCopy, teaserMedia, type LaunchMode } from "@/lib/teaser";
import { toast } from "sonner";
import { ShareSheetBody } from "@/components/ShareSheet";
import { publishToWorld, setProjectCover, updateProject } from "@/lib/projects.functions";
import { SAFETY_COPY, safetyErrorText } from "@/lib/moderation/safety-review";
import { getMyCredits } from "@/lib/credits.functions";
import { PUBLISH_CATEGORIES, slugify, type PublishCategory } from "@/lib/publish-rules";
import { ARCADE_COPY } from "@/lib/arcade-catalog";
import { useI18n } from "@/lib/i18n";
import { playSystemSound } from "@/lib/sound";
import { checkSlug } from "@/lib/tools.functions";
import { TOOLS_COPY } from "@/lib/tools/copy";
import { CustomDomainModal } from "@/components/project/CustomDomainModal";
import { communityCopy } from "@/lib/community/copy";
import { QualityCheckPanel } from "@/components/publish/QualityCheckPanel";
import { QUALITY_COPY } from "@/lib/quality-check";

type P = { id: string; name: string; code?: string | null; is_published: boolean; publish_slug: string | null; category?: string; tagline?: string; remix_locked?: boolean; launch_mode?: string | null; teaser_media_url?: string | null; teaser_target_date?: string | null; cover_url?: string | null; thumbnail_url?: string | null };

export function PublishLaunchpad({ project, onClose, onPublished, onFix }: { project: P; onClose: () => void; /** Called after a launch, e.g. to take a fresh in-game picture for the card. */ onPublished?: () => void; /** Sends quality-check issues to the builder's free auto-fix. */ onFix?: (prompt: string) => void }) {
  useEscape(true, onClose);
  const { t, lang } = useI18n();
  const cat = ARCADE_COPY[lang];
  const qc = useQueryClient();
  const publishFn = useServerFn(publishToWorld);
  const updateFn = useServerFn(updateProject);
  const creditsFn = useServerFn(getMyCredits);
  const { data: credits } = useQuery({ queryKey: ["credits"], queryFn: () => creditsFn() });
  const isPro = !!credits?.isPro;

  const [name, setName] = useState(project.name === "יצירה חדשה" ? "" : project.name);
  const [category, setCategory] = useState<PublishCategory>((PUBLISH_CATEGORIES as readonly string[]).includes(project.category ?? "") ? (project.category as PublishCategory) : "arcade");
  const [tagline, setTagline] = useState(project.tagline ?? "");
  const [slug, setSlug] = useState(project.publish_slug ?? slugify(project.name));
  const [locked, setLocked] = useState(!!project.remix_locked);
  const [done, setDone] = useState<string | null>(null);
  // The quality check's result: after a failure the launch button reads "Publish anyway".
  const [quality, setQuality] = useState<"ready" | "review" | null>(null);
  const tz = teaserCopy(lang);
  const isTeaserNow = project.is_published && project.launch_mode === "teaser";
  const [mode, setMode] = useState<LaunchMode>(isTeaserNow ? "teaser" : "live");
  const [media, setMedia] = useState(project.teaser_media_url ?? "");
  const [date, setDate] = useState(project.teaser_target_date ?? "");
  const [uploading, setUploading] = useState(false);
  const mediaOk = !media || isTeaserMediaUrl(media);
  // A picture or GIF for the teaser goes to the covers bucket as is (GIFs keep their animation).
  const uploadMedia = async (file: File) => {
    if (!(TEASER_MEDIA_TYPES as readonly string[]).includes(file.type) || file.size > MAX_TEASER_MEDIA_BYTES) return toast.error(tz.mediaHint);
    setUploading(true);
    try {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) throw new Error("auth");
      const ext = file.type.split("/")[1]!.replace("jpeg", "jpg");
      const path = `${uid}/teaser-${project.id}-${Date.now()}.${ext}`;
      const bucket = supabase.storage.from(COVER_BUCKET);
      const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
      if (error) throw error;
      setMedia(bucket.getPublicUrl(path).data.publicUrl);
    } catch {
      toast.error(tz.uploadFailed);
    } finally {
      setUploading(false);
    }
  };
  // The Arcade card's picture: a cover the creator uploads (kept as is, so GIFs stay animated),
  // else the automatic screenshot of the creation.
  const lc = launchCopy(lang);
  const coverFn = useServerFn(setProjectCover);
  const startCover = parseCover(project.cover_url);
  const [customCover, setCustomCover] = useState<string | null>(startCover?.kind === "image" ? startCover.url : null);
  const [coverBusy, setCoverBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const cardImage = customCover ?? project.thumbnail_url ?? null;
  const saveCover = async (url: string | null) => {
    setCoverBusy(true);
    try {
      await coverFn({ data: { projectId: project.id, cover: url } });
      setCustomCover(url);
      if (url) toast.success(lc.coverSaved);
      void qc.invalidateQueries({ queryKey: ["project", project.id] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
    } catch {
      toast.error(lc.coverFailed);
    } finally {
      setCoverBusy(false);
    }
  };
  const uploadCover = async (file: File) => {
    const problem = launchCoverProblem(file);
    if (problem) return toast.error(problem === "type" ? lc.badType : lc.tooBig);
    setCoverBusy(true);
    try {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) throw new Error("auth");
      const ext = file.type.split("/")[1]!.replace("jpeg", "jpg");
      const path = `${uid}/cover-${project.id}-${Date.now()}.${ext}`;
      const bucket = supabase.storage.from(COVER_BUCKET);
      const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
      if (error) throw error;
      await saveCover(bucket.getPublicUrl(path).data.publicUrl);
    } catch {
      toast.error(lc.coverFailed);
      setCoverBusy(false);
    }
  };
  const tc = TOOLS_COPY[lang];
  const [domainOpen, setDomainOpen] = useState(false);
  const checkFn = useServerFn(checkSlug);
  const [debounced, setDebounced] = useState(slug);
  useEffect(() => { const t = setTimeout(() => setDebounced(slug), 350); return () => clearTimeout(t); }, [slug]);
  const slugCheck = useQuery({
    queryKey: ["slug-check", project.id, debounced],
    queryFn: () => checkFn({ data: { slug: debounced, projectId: project.id } }),
    enabled: !!debounced,
    staleTime: 15_000,
  });
  const slugState = slug !== debounced || slugCheck.isFetching ? "checking" : slugCheck.data ? (slugCheck.data.available ? "free" : slugCheck.data.reason) : null;

  const safety = SAFETY_COPY[lang] ?? SAFETY_COPY.en;
  const launch = useMutation({
    mutationFn: (m: LaunchMode = mode) =>
      publishFn({ data: { id: project.id, name: name.trim() || project.name, category, tagline, slug, remixLocked: locked, mode: m, teaserMedia: m === "teaser" ? media.trim() || null : null, teaserDate: m === "teaser" ? date || null : null } }),
    onSuccess: (r) => {
      if (r.pending) {
        // Held for review: not public yet, so no link to share and no celebration.
        qc.invalidateQueries({ queryKey: ["project", project.id] });
        toast(safety.pending, { duration: 8000 });
        onClose();
        return;
      }
      setDone(r.slug);
      onPublished?.();
      playSystemSound("success");
      qc.invalidateQueries({ queryKey: ["project", project.id] });
      void qc.invalidateQueries({ queryKey: ["published-games"] });
      const cc = communityCopy(lang);
      if (r.mode === "teaser") toast.success(tz.badge, { className: "launch-toast", duration: 5000 });
      else if (isTeaserNow) toast.success(fill(tz.launched, { n: r.notified }), { className: "launch-toast", duration: 7000 });
      else
        toast.success(cc.launched(name.trim() || project.name), {
          description: r.notified ? cc.notified(r.notified) : undefined,
          className: "launch-toast",
          duration: 6000,
        });
    },
    onError: (e: Error) =>
      toast.error(safetyErrorText(e.message, safety) ?? (e.message === "TEASER_NOT_READY" ? tz.notReady : e.message === "TEASER_BAD_MEDIA" ? tz.badUrl : e.message), { duration: 8000 }),
  });
  const unpublish = useMutation({
    mutationFn: () => updateFn({ data: { id: project.id, is_published: false } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["project", project.id] }); toast.success(t("בוטל הפרסום")); onClose(); },
  });

  const url = done ? `${SITE_ORIGIN}/p/${done}` : "";
  const field = "mt-1 w-full rounded-xl border border-purple/40 bg-black/30 px-3 py-2 text-sm outline-hidden focus:border-purple";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={t("חלון ההשקה")} className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-purple/50 bg-card/90 p-5 shadow-[0_0_40px_rgba(168,85,247,.35)] backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="close" className="absolute end-3 top-3 rounded-full p-1 text-muted-foreground hover:text-foreground"><X size={18} /></button>
        {done ? (
          <div className="py-4 text-center">
            <Rocket className="mx-auto text-purple drop-shadow-[0_0_12px_rgba(168,85,247,.9)]" size={48} />
            <h3 className="mt-3 font-display text-2xl">{t("היצירה שלך שוגרה לעולם! ✨")}</h3>
            {url && (
              <div className="mt-4 text-start">
                <ShareSheetBody url={url} name={name.trim() || project.name} cover={cardImage} tagline={tagline || null} />
              </div>
            )}
            <Link to="/arcade" className="lux-btn mt-4 lux-accent !py-2 text-sm text-white">{t("צפה בארקייד")}</Link>
          </div>
        ) : (
          <>
            <h3 className="flex items-center gap-2 font-display text-xl"><Rocket size={20} className="text-purple drop-shadow-[0_0_8px_rgba(168,85,247,.8)]" /> {lc.title}</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">{lc.sub}</p>

            {/* The card exactly as the Arcade will show it, updated as you type. */}
            <article className="mt-4 overflow-hidden rounded-2xl border border-purple/45 bg-card/70 p-3 shadow-[0_0_34px_-8px_rgba(168,85,247,.6)] backdrop-blur-xl">
              <div
                className={`relative mb-3 aspect-[16/10] overflow-hidden rounded-xl border bg-[#0e0919] transition ${dragOver ? "border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,.6)]" : "border-white/10"}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) void uploadCover(f); }}
              >
                {cardImage ? (
                  <img src={cardImage} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover object-top" />
                ) : (
                  <div className="grid h-full place-items-center" style={{ background: "radial-gradient(circle at 30% 30%, oklch(0.7 0.25 300 / .7), transparent 60%), radial-gradient(circle at 75% 80%, oklch(0.6 0.2 200 / .6), transparent 55%), #0e0919" }}>
                    <span className="font-display text-4xl font-bold text-white/90 drop-shadow">{(name || project.name).charAt(0)}</span>
                  </div>
                )}
                {coverBusy && <div className="absolute inset-0 grid place-items-center bg-black/50"><Loader2 className="animate-spin text-white" /></div>}
                <div className="absolute bottom-2 end-2 flex gap-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-black/75">
                    <ImagePlus size={13} /> {customCover ? lc.replace : lc.upload}
                    <input type="file" accept={LAUNCH_COVER_TYPES.join(",")} className="hidden" disabled={coverBusy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void uploadCover(f); }} />
                  </label>
                  {customCover && (
                    <button type="button" onClick={() => void saveCover(null)} className="rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-xs text-white/85 backdrop-blur hover:text-rose-300">{lc.remove}</button>
                  )}
                </div>
              </div>
              <div className="text-xs text-purple">{cat[category]}</div>
              <div className="truncate font-display text-lg">{name || project.name}</div>
              <div className="line-clamp-2 min-h-5 text-sm text-muted-foreground">{tagline || "…"}</div>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground"><Play size={12} /> {cat.play}</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-muted-foreground"><Heart size={12} /> 0</span>
              </div>
            </article>
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">{customCover ? lc.coverHint : `${lc.auto} · ${lc.coverHint}`}</p>

            <label className="mt-4 block text-sm">{lc.name}
              <input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder={project.name} className={field} />
            </label>
            <label className="mt-3 block text-sm">{lc.tagline} <span className="text-xs text-muted-foreground">{tagline.length}/100</span>
              <input value={tagline} maxLength={100} onChange={(e) => setTagline(e.target.value)} className={field} />
            </label>

            <div className="mt-4 text-sm">{lc.category}</div>
            <div className="-mx-1 mt-1.5 overflow-x-auto px-1 pb-1 scrollbar-none">
              <SlidingPill
                label={lc.category}
                value={category}
                onChange={setCategory}
                className="w-max"
                options={PUBLISH_CATEGORIES.map((k) => ({ id: k, label: cat[k] ?? k }))}
              />
            </div>

            {isTeaserNow && (
              <div className="mt-4 rounded-2xl border border-cyan-300/40 bg-gradient-to-br from-cyan-500/15 via-purple-600/15 to-transparent p-4 shadow-[0_0_24px_-6px_rgba(34,211,238,.5)]">
                <div className="text-xs font-bold uppercase tracking-widest text-cyan-200">{tz.badge}</div>
                <p className="mt-1 text-sm text-white/75">{tz.launchNowHelp}</p>
                <button
                  type="button"
                  onClick={() => { setMode("live"); launch.mutate("live"); }}
                  disabled={launch.isPending}
                  className="upgrade-glow mt-3 w-full rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 text-base font-bold text-white shadow-[0_0_24px_rgba(34,211,238,.5)] disabled:opacity-60"
                >
                  {tz.launchNow}
                </button>
              </div>
            )}

            <div className="mt-4 text-sm">{lc.mode}</div>
            <div className="mt-1.5 overflow-x-auto scrollbar-none">
              <SlidingPill
                label={lc.mode}
                value={mode}
                onChange={setMode}
                className="w-max"
                options={[
                  { id: "live", label: tz.modeLive, icon: <Rocket size={14} /> },
                  { id: "teaser", label: tz.modeTeaser, icon: <Sparkles size={14} /> },
                ]}
              />
            </div>
            {mode === "teaser" && (
              <div className="mt-3 space-y-3 rounded-2xl border border-purple/30 bg-black/20 p-3">
                <p className="text-xs text-muted-foreground">{tz.teaserHelp}</p>
                <label className="block text-sm">{tz.media}
                  <div className="mt-1 flex gap-2">
                    <input dir="ltr" value={media} onChange={(e) => setMedia(e.target.value.trim())} placeholder="https://youtu.be/… · https://…/promo.gif" className={field + " !mt-0"} aria-invalid={!mediaOk} />
                    <label className={`lux-btn shrink-0 cursor-pointer !px-3 !py-2 text-sm ${uploading ? "opacity-60" : ""}`}>
                      {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} {tz.upload}
                      <input type="file" accept={TEASER_MEDIA_TYPES.join(",")} className="hidden" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void uploadMedia(f); }} />
                    </label>
                  </div>
                  <span className={`text-xs ${mediaOk ? "text-muted-foreground" : "text-amber-400"}`}>{mediaOk ? tz.mediaHint : tz.badUrl}</span>
                </label>
                {media && mediaOk && teaserMedia(media)?.kind === "image" && (
                  <img src={media} alt="" referrerPolicy="no-referrer" className="max-h-32 rounded-xl border border-white/10 object-cover" />
                )}
                <label className="block text-sm">{tz.date}
                  <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className={field} />
                </label>
              </div>
            )}

            <details className="group mt-4 rounded-2xl border border-purple/25 bg-black/15 px-3 py-2 open:pb-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-muted-foreground">
                <span className="flex items-center gap-1.5"><Globe size={14} /> {lc.advanced}</span>
                <ChevronDown size={16} className="transition group-open:rotate-180" />
              </summary>
              <label className="mt-3 block text-sm">{t("קישור ישיר")}
                <div dir="ltr" className="mt-1 flex items-center gap-1 text-sm"><span className="shrink-0 text-muted-foreground">/p/</span>
                  <input value={slug} maxLength={40} onChange={(e) => setSlug(slugify(e.target.value) || e.target.value.replace(/[^a-zA-Z0-9-]/g, ""))} className={field + " !mt-0"} />
                </div>
                <span role="status" className={`text-xs ${slugState === "free" ? "text-emerald-400" : slugState && slugState !== "checking" ? "text-amber-400" : "text-muted-foreground"}`}>
                  {slugState === "free" ? `✓ ${tc.slugFree}` : slugState === "taken" ? tc.slugTaken : slugState === "short" ? tc.slugShort : slugState === "reserved" ? tc.slugReserved : slugState === "checking" ? tc.slugChecking : t("אותיות באנגלית ומספרים בלבד")}
                </span>
                <button type="button" onClick={() => setDomainOpen(true)} className="ms-2 text-xs text-accent underline">🌐 {tc.domainButton}</button>
              </label>
              <div className="mt-3 rounded-xl border border-purple/25 bg-black/20 p-3">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                  <span className="flex items-center gap-1">🔒 {communityCopy(lang).protectLabel} {showProMark(isPro) && <><Crown size={14} className="text-yellow-400" /> Pro</>}</span>
                  <button type="button" role="switch" aria-checked={isPro && locked} aria-label={communityCopy(lang).protectLabel} disabled={!isPro} onClick={() => setLocked((l) => !l)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${isPro && locked ? "bg-purple" : "bg-muted"} disabled:opacity-50`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${isPro && locked ? "start-5" : "start-0.5"}`} />
                  </button>
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  {isPro ? (locked ? <><Lock size={12} /> {t("נעול — אף אחד לא יוכל לשכפל")}</> : <><Unlock size={12} /> {t("פתוח — כולם יכולים לעשות רמיקס")}</>) : t("נעילת רמיקס בלעדית ל-Pro. אצלך הרמיקס פתוח לקהילה.")}
                </p>
              </div>
            </details>
            {domainOpen && <CustomDomainModal projectId={project.id} published={project.is_published} onClose={() => setDomainOpen(false)} />}

            {project.code != null && (
              <QualityCheckPanel
                lang={lang}
                code={project.code ?? ""}
                hasCover={!!customCover}
                onResult={setQuality}
                {...(onFix ? { onFix } : {})}
              />
            )}
            <button onClick={() => launch.mutate(mode)} disabled={launch.isPending || coverBusy || (mode === "teaser" && !mediaOk)} className="upgrade-glow mt-5 w-full rounded-2xl bg-gradient-to-r from-purple-600 via-fuchsia-500 to-purple-600 py-3.5 text-base font-bold text-white shadow-[0_0_28px_rgba(168,85,247,.75)] transition hover:shadow-[0_0_40px_rgba(168,85,247,.95)] disabled:opacity-60">
              {launch.isPending ? t("משגר…") : quality === "review" ? QUALITY_COPY[lang].publishAnyway : mode === "teaser" ? tz.publishTeaser : project.is_published && !isTeaserNow ? lc.update : lc.launch}
            </button>
            {project.is_published && (
              <button onClick={() => unpublish.mutate()} className="mt-2 w-full text-xs text-muted-foreground underline">{t("בטל פרסום")}</button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
