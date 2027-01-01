import { useMemo, useState } from "react";
import { useEscape } from "@/hooks/useEscape";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Apple,
  Check,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Smartphone,
  X,
} from "lucide-react";
import { zipSync, strToU8 } from "fflate";
import { toast } from "sonner";
import { getMyCredits } from "@/lib/credits.functions";
import { authorizeProjectExport } from "@/lib/projects.functions";
import { buildAndroidPackage } from "@/lib/native-export.functions";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { LANGS, useI18n, type Lang } from "@/lib/i18n";
import { allListings, storeListing } from "@/lib/native-export/listing";
import { ICON_SPECS, SPLASH_SPECS, drawIcon, drawSplash } from "@/lib/native-export/icons";
import { IOS_ICON_PIXELS, xcodeProjectFiles, targetNameFor } from "@/lib/native-export/xcode";
import { appManifestUrl, pwabuilderManualUrl } from "@/lib/native-export/android";
import { STORE_COPY } from "@/lib/native-export/store-copy";
import { SlidingPill } from "@/components/builder/SlidingPill";
import { AndroidMark, AppleMark } from "@/components/native/StoreIcons";

export type NativeExportProject = {
  id: string;
  name: string;
  code: string;
  tagline?: string;
  category?: string;
  is_published: boolean;
  publish_slug: string | null;
};

function download(bytes: Uint8Array, name: string, type = "application/zip") {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function canvasPng(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): Promise<Uint8Array> {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("canvas");
  draw(ctx);
  const blob: Blob = await new Promise((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png"),
  );
  return new Uint8Array(await blob.arrayBuffer());
}

const fileSafe = (s: string) => s.replace(/[\\/:*?"<>|]/g, "-").trim() || "cravio-app";

export function NativeExportDialog({
  project,
  onClose,
}: {
  project: NativeExportProject;
  onClose: () => void;
}) {
  const { lang, dir } = useI18n();
  const c = GROWTH_COPY[lang];
  const sc = STORE_COPY[lang];
  const [tab, setTab] = useState<"ios" | "android" | "assets">("ios");
  useEscape(true, onClose);
  const creditsFn = useServerFn(getMyCredits);
  const authorizeFn = useServerFn(authorizeProjectExport);
  const androidFn = useServerFn(buildAndroidPackage);
  const { data: credits, isPending } = useQuery({
    queryKey: ["my-credits"],
    queryFn: () => creditsFn(),
  });
  const isPro = credits?.isPro === true;
  const [pickedLang, setListLang] = useState<Lang | null>(null);
  const listLang = pickedLang ?? lang;
  const [manualUrl, setManualUrl] = useState<string | null>(null);
  const slug = project.publish_slug ?? project.id.slice(0, 8);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const source = {
    name: project.name,
    tagline: project.tagline,
    category: project.category,
    url:
      project.is_published && project.publish_slug
        ? `${origin}/p/${project.publish_slug}`
        : undefined,
  };
  const listing = useMemo(
    () => storeListing(listLang, source),
    [listLang, project.name, project.tagline, project.category],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  const android = useMutation({
    mutationFn: () => androidFn({ data: { projectId: project.id } }),
    onSuccess: (r) => {
      if (r.ok) {
        const bin = atob(r.zipBase64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        download(bytes, r.fileName);
        toast.success(c.androidReady, { duration: 9000 });
        setManualUrl(null);
      } else if (r.reason === "unpublished") {
        toast.error(c.needsPublish);
      } else {
        setManualUrl(r.manualUrl);
      }
    },
    // Network or service trouble: build by hand on PWABuilder instead.
    onError: () => setManualUrl(pwabuilderManualUrl(origin, slug)),
  });

  const ios = useMutation({
    mutationFn: async () => {
      await authorizeFn();
      const icons: Record<number, Uint8Array> = {};
      for (const px of IOS_ICON_PIXELS)
        icons[px] = await canvasPng(px, px, (ctx) => drawIcon(ctx, px, project.name, "icon"));
      const files = xcodeProjectFiles({ name: project.name, slug, html: project.code, icons });
      const root = targetNameFor(project.name);
      const zipped: Record<string, Uint8Array> = {};
      for (const [k, v] of Object.entries(files)) zipped[`${root}/${k}`] = v;
      download(zipSync(zipped), `${fileSafe(project.name)}-ios.zip`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const assets = useMutation({
    mutationFn: async () => {
      await authorizeFn();
      const out: Record<string, Uint8Array> = {};
      for (const spec of ICON_SPECS) {
        out[`icons/${spec.path}`] = await canvasPng(spec.size, spec.size, (ctx) =>
          drawIcon(ctx, spec.size, project.name, spec.kind),
        );
      }
      for (const s of SPLASH_SPECS) {
        out[s.path] = await canvasPng(s.w, s.h, (ctx) => drawSplash(ctx, s.w, s.h, project.name));
      }
      // Play feature graphic 1024×500.
      out["android/feature-graphic-1024x500.png"] = await canvasPng(1024, 500, (ctx) =>
        drawSplash(ctx, 1024, 500, project.name),
      );
      for (const l of allListings(source)) {
        out[`listing/${l.lang}/name.txt`] = strToU8(l.name);
        out[`listing/${l.lang}/subtitle.txt`] = strToU8(l.subtitle);
        out[`listing/${l.lang}/short-description.txt`] = strToU8(l.tagline);
        out[`listing/${l.lang}/description.txt`] = strToU8(l.description);
        out[`listing/${l.lang}/keywords.txt`] = strToU8(l.keywords.join(", "));
        out[`listing/${l.lang}/privacy-policy.txt`] = strToU8(l.privacy);
      }
      download(zipSync(out), `${fileSafe(project.name)}-store-assets.zip`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const copyText = (text: string) => {
    void navigator.clipboard.writeText(text);
    toast.success(c.copied);
  };
  const busy = android.isPending || ios.isPending || assets.isPending;
  const card = "rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl";
  const btn =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50";

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={c.nativeTitle}
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-purple-500/40 bg-[#0e0919]/95 p-5 text-white shadow-[0_0_50px_-8px_rgba(168,85,247,.55)] sm:rounded-3xl"
      >
        <button
          onClick={onClose}
          aria-label={c.close}
          className="absolute end-3 top-3 rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
        <h2 className="flex items-center gap-2 pe-8 font-display text-xl">
          <Smartphone className="text-cyan-300" size={22} /> {c.nativeTitle}
        </h2>
        <p className="mt-1 text-sm text-white/60">{c.nativeSub}</p>

        {isPending ? (
          <div className="grid h-40 place-items-center">
            <Loader2 className="animate-spin text-purple-700 dark:text-purple-300" />
          </div>
        ) : !isPro ? (
          <div className="mt-5 overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-purple-700/30 via-fuchsia-700/15 to-cyan-600/20 p-5 text-center">
            <div className="mx-auto flex w-max gap-3 opacity-80">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-black/40">
                <Smartphone className="text-emerald-300" />
              </span>
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-black/40">
                <Apple className="text-white" />
              </span>
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-black/40">
                <ImageIcon className="text-cyan-300" />
              </span>
            </div>
            <h3 className="mt-4 flex items-center justify-center gap-2 font-display text-lg">
              <Crown size={18} className="text-amber-700 dark:text-amber-300" /> {c.nativePreviewTitle}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/70">{c.nativePreviewBody}</p>
            <button
              onClick={() => {
                onClose();
                openCreditPlans({ mode: "plans" });
              }}
              className={`upgrade-glow ${btn} mt-4 bg-gradient-to-r from-purple-600 to-cyan-500`}
            >
              <Crown size={16} /> {c.upgrade}
            </button>
          </div>
        ) : (
          <div className="mt-5 grid gap-3">
            <div className="overflow-x-auto scrollbar-none">
              <SlidingPill
                label={c.nativeTitle}
                value={tab}
                onChange={setTab}
                className="w-max"
                options={[
                  { id: "ios", label: sc.tabIos, icon: <AppleMark size={14} /> },
                  {
                    id: "android",
                    label: sc.tabAndroid,
                    icon: <AndroidMark size={14} className="text-emerald-300" />,
                  },
                  {
                    id: "assets",
                    label: sc.tabAssets,
                    icon: <ImageIcon size={14} className="text-cyan-300" />,
                  },
                ]}
              />
            </div>
            {tab === "android" && (
              <section className={card}>
                <h3 className="flex items-center gap-2 font-semibold">
                  <AndroidMark size={18} className="text-emerald-300" /> {c.android}
                </h3>
                <p className="mt-1 text-sm text-white/60">{c.androidBody}</p>
                {!project.is_published && (
                  <p className="mt-2 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                    {c.needsPublish}
                  </p>
                )}
                <button
                  disabled={busy || !project.is_published}
                  onClick={() => android.mutate()}
                  className={`${btn} mt-3 bg-emerald-600 hover:bg-emerald-500`}
                >
                  {android.isPending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> {c.buildingAndroid}
                    </>
                  ) : (
                    <>
                      <Download size={16} /> {c.buildAndroid}
                    </>
                  )}
                </button>
                <ul className="mt-3 space-y-1 text-xs text-white/65">
                  <li className="flex items-center gap-1.5">
                    <Check size={12} className="text-emerald-300" /> {sc.apk}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={12} className="text-emerald-300" /> {sc.aab}
                  </li>
                </ul>
                <p className="mt-2 text-[11px] text-amber-200/80">{sc.keystoreNote}</p>
                {manualUrl && (
                  <div className="mt-3 space-y-1.5 rounded-lg bg-white/5 p-3 text-xs text-white/70">
                    <p>{c.androidFailed}</p>
                    <div className="flex flex-wrap gap-3">
                      <a
                        href={manualUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-cyan-300 underline"
                      >
                        {c.androidManual} <ExternalLink size={12} />
                      </a>
                      {project.publish_slug && (
                        <a
                          href={appManifestUrl(origin, project.publish_slug)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-cyan-300 underline"
                        >
                          {sc.manifest} <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}

            {tab === "ios" && (
              <section className={card}>
                <h3 className="flex items-center gap-2 font-semibold">
                  <AppleMark size={18} /> {c.ios}
                </h3>
                <p className="mt-1 text-sm text-white/60">{c.iosBody}</p>
                <p className="mt-2 text-xs text-white/50">{sc.iosIncludes}</p>
                <button
                  disabled={busy}
                  onClick={() => ios.mutate()}
                  className={`${btn} mt-3 bg-white/15 hover:bg-white/25`}
                >
                  {ios.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}{" "}
                  {c.downloadXcode}
                </button>
                <ol className="mt-3 list-decimal space-y-1 ps-5 text-xs text-white/60">
                  {c.iosSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <p className="mt-2 text-[11px] text-white/45">{c.appStoreNote}</p>
              </section>
            )}

            {tab === "assets" && (
              <>
                <section className={card}>
                  <h3 className="flex items-center gap-2 font-semibold">
                    <ImageIcon size={18} className="text-cyan-300" /> {c.assets}
                  </h3>
                  <p className="mt-1 text-sm text-white/60">{c.assetsBody}</p>
                  <button
                    disabled={busy}
                    onClick={() => assets.mutate()}
                    className={`${btn} mt-3 bg-purple-600 hover:bg-purple-500`}
                  >
                    {assets.isPending ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Download size={16} />
                    )}{" "}
                    {c.downloadAssets}
                  </button>
                </section>

                <section className={card}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{c.listing}</h3>
                    <div className="flex gap-1">
                      {LANGS.map((l) => (
                        <button
                          key={l.code}
                          onClick={() => setListLang(l.code)}
                          aria-pressed={listLang === l.code}
                          className={`rounded-full px-2 py-0.5 text-sm ${listLang === l.code ? "bg-purple-600" : "bg-white/5 hover:bg-white/10"}`}
                        >
                          {l.flag}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div
                    dir={LANGS.find((l) => l.code === listLang)?.dir}
                    className="mt-3 space-y-2 text-sm"
                  >
                    {(
                      [
                        [c.listingName, listing.name],
                        [sc.subtitle, listing.subtitle],
                        [sc.shortDesc, listing.tagline],
                        [sc.fullDesc, listing.description],
                        [c.listingKeywords, listing.keywords.join(", ")],
                        [sc.privacyTemplate, listing.privacy],
                      ] as const
                    ).map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-black/30 p-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wide text-white/45">
                          {label}
                          <button
                            onClick={() => copyText(value)}
                            aria-label={c.copy}
                            className="rounded p-1 text-white/50 hover:text-white"
                          >
                            <Copy size={13} />
                          </button>
                        </div>
                        <p
                          className={`mt-1 whitespace-pre-line text-white/85 ${value.length > 200 ? "line-clamp-4" : ""}`}
                        >
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-white/40">
                    <Check size={12} /> {listing.name.length}/30 · {listing.subtitle.length}/30 ·{" "}
                    {listing.tagline.length}/80
                  </p>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
