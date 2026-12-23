import { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createProject } from "@/lib/projects.functions";
import { useI18n } from "@/lib/i18n";
import { SlidingPill } from "@/components/builder/SlidingPill";
import { CanvasSize } from "@/components/studio/CanvasSize";
import { browserCreationStorage, saveCreationHandoff } from "@/lib/creation-handoff";
import {
  CANVAS_MAX,
  CANVAS_MIN,
  STUDIO_IDS,
  STUDIO_LABELS,
  cleanCanvas,
  rememberPreset,
  saveLocalStudio,
  saveSeed,
  type Lang,
  type StudioId,
} from "@/lib/studios";
import {
  CREATE_CATEGORIES,
  CREATE_ITEMS,
  canBuildFromPrompt,
  createCopy,
  filterCreateItems,
  nameFromPrompt,
  type CreateCategory,
  type CreateItem,
} from "@/lib/create-catalog";

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** Starts a creation (from a template, a custom size or a typed idea). Guests are sent to sign in. */
function useStartCreation(onDone: () => void) {
  const navigate = useNavigate();
  const createFn = useServerFn(createProject);
  const [busy, setBusy] = useState<string | null>(null);

  async function run(key: string, make: () => Promise<string>, failed: string) {
    if (busy) return;
    setBusy(key);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        onDone();
        await navigate({ to: "/auth" });
        return;
      }
      const id = await make();
      onDone();
      await navigate({ to: "/build/$projectId", params: { projectId: id } });
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : failed);
    } finally {
      setBusy(null);
    }
  }
  return { busy, run, createFn };
}

export function CreateCreationModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { lang, dir } = useI18n();
  const L = (["he", "en", "ar", "ru", "es"].includes(lang) ? lang : "he") as Lang;
  const c = createCopy(L);
  const { busy, run, createFn } = useStartCreation(() => onOpenChange(false));
  const [category, setCategory] = useState<CreateCategory>("all");
  const [query, setQuery] = useState("");
  const [prompt, setPrompt] = useState("");
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const items = useMemo(() => filterCreateItems(CREATE_ITEMS, category, query), [category, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setCategory("all");
    // The fast prompt is ready to type into (not on touch screens, where the keyboard would cover the window).
    if (window.matchMedia?.("(pointer: fine)").matches) setTimeout(() => promptRef.current?.focus(), 80);
  }, [open]);

  function startItem(it: CreateItem) {
    const name = it.name[L];
    void run(
      it.id,
      async () => {
        const row = await createFn({ data: { name, studio: it.studio, canvas: it.canvas ?? null } });
        saveLocalStudio(row.id, { studio: it.studio, canvas: it.canvas ?? null });
        // Dashboards carry what to build; other templates leave the request for the person.
        saveSeed(row.id, it.category === "dashboards" ? `${name}: ${it.brief}` : `${name}: `);
        rememberPreset(it.id);
        return row.id;
      },
      c.failed,
    );
  }

  /** The person pressed Build: the creation opens and starts building their idea. */
  function buildFromPrompt(text: string) {
    if (!canBuildFromPrompt(text)) return;
    void run(
      "prompt",
      async () => {
        const row = await createFn({ data: { name: nameFromPrompt(text) } });
        saveCreationHandoff(row.id, { prompt: text.trim(), attachments: [], tier: "fast" }, browserCreationStorage());
        return row.id;
      },
      c.failed,
    );
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xl data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          dir={dir}
          className="fixed left-1/2 top-1/2 z-[81] flex h-[min(92dvh,780px)] w-[calc(100vw-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-purple-400/30 bg-[#0e0919]/90 text-foreground shadow-[0_0_0_1px_rgba(255,255,255,0.04)_inset,0_30px_90px_-20px_rgba(168,85,247,0.55)] outline-none backdrop-blur-2xl data-[state=open]:animate-in data-[state=open]:zoom-in-95 data-[state=open]:fade-in-0"
        >
          <div aria-hidden className="pointer-events-none absolute -top-32 start-1/4 h-64 w-64 rounded-full bg-purple-600/25 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 end-10 h-56 w-56 rounded-full bg-cyan-500/15 blur-3xl" />

          {/* Header + fast prompt */}
          <div className="relative shrink-0 border-b border-foreground/10 p-5 pb-4 md:p-7 md:pb-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="font-display text-2xl font-extrabold md:text-3xl">{c.title}</Dialog.Title>
                <Dialog.Description className="mt-0.5 text-sm text-foreground/55">{c.sub}</Dialog.Description>
              </div>
              <Dialog.Close aria-label={c.close} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-foreground/10 bg-foreground/5 text-foreground/70 transition hover:bg-foreground/10 hover:text-foreground">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>

            <form
              className="group relative mt-4 rounded-2xl p-[1.5px] [background:linear-gradient(120deg,rgba(168,85,247,.75),rgba(255,255,255,.08)_45%,rgba(34,211,238,.6))] focus-within:shadow-[0_0_34px_-6px_rgba(168,85,247,.75)]"
              onSubmit={(e) => {
                e.preventDefault();
                buildFromPrompt(prompt);
              }}
            >
              <div className="flex items-end gap-2 rounded-[15px] bg-[#0b0716]/95 p-2 ps-3">
                <Sparkles className="mb-2.5 h-4 w-4 shrink-0 text-purple-300" aria-hidden />
                <label className="sr-only" htmlFor="create-fast-prompt">{c.promptLabel}</label>
                <textarea
                  id="create-fast-prompt"
                  ref={promptRef}
                  dir="auto"
                  rows={2}
                  value={prompt}
                  maxLength={4000}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      buildFromPrompt(prompt);
                    }
                  }}
                  placeholder={c.promptPlaceholder}
                  className="min-h-[3rem] flex-1 resize-none bg-transparent py-1.5 text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground/80 md:text-sm"
                />
                <button
                  type="submit"
                  disabled={!canBuildFromPrompt(prompt) || !!busy}
                  className="upgrade-glow shrink-0 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold text-white shadow-[0_0_22px_rgba(168,85,247,.55)] transition disabled:animate-none disabled:opacity-40"
                >
                  {busy === "prompt" ? <Loader2 className="h-4 w-4 animate-spin" /> : c.build}
                </button>
              </div>
            </form>
          </div>

          {/* Categories + search */}
          <div className="relative shrink-0 space-y-3 px-5 pt-4 md:px-7">
            <div className="-mx-1 overflow-x-auto px-1 pb-1 scrollbar-none">
              <SlidingPill
                label={c.title}
                value={category}
                onChange={setCategory}
                className="w-max"
                options={CREATE_CATEGORIES.map((id) => ({ id, label: c.categories[id] }))}
              />
            </div>
            {category !== "custom" && (
              <label className="flex items-center gap-2 rounded-full border border-foreground/10 bg-foreground/[0.04] px-4 py-2 focus-within:border-purple-400/50">
                <Search className="h-4 w-4 shrink-0 text-foreground/45" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={c.search}
                  aria-label={c.search}
                  className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/80 md:text-sm"
                />
                {query && (
                  <button type="button" onClick={() => setQuery("")} aria-label={c.close} className="text-foreground/45 hover:text-foreground">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>
            )}
          </div>

          <div className="relative min-h-[240px] flex-1 overflow-y-auto overscroll-contain p-5 pt-4 md:px-7 md:pb-7">
            {category === "custom" ? (
              <CustomSize c={c} lang={L} busy={busy === "custom"} disabled={!!busy} onCreate={(studio, canvas) =>
                void run("custom", async () => {
                  const name = fill(c.customName, { w: canvas.w, h: canvas.h });
                  const row = await createFn({ data: { name, studio, canvas } });
                  saveLocalStudio(row.id, { studio, canvas });
                  saveSeed(row.id, `${name}: `);
                  return row.id;
                }, c.failed)
              } />
            ) : items.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {items.map((it) => (
                  <TemplateCard key={it.id} item={it} lang={L} busy={busy === it.id} disabled={!!busy} onPick={() => startItem(it)} />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm text-foreground/60">{c.noResults}</p>
                <button
                  type="button"
                  disabled={!!busy || !canBuildFromPrompt(query)}
                  onClick={() => buildFromPrompt(query)}
                  className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-purple-400/50 bg-purple-500/15 px-5 py-3 font-semibold text-purple-100 shadow-[0_0_24px_-6px_rgba(168,85,247,.7)] transition hover:bg-purple-500/25 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" /> {fill(c.useAsPrompt, { q: query.trim() })}
                </button>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TemplateCard({ item, lang, busy, disabled, onPick }: { item: CreateItem; lang: Lang; busy: boolean; disabled: boolean; onPick: () => void }) {
  const ratio = item.canvas ? Math.min(1.6, Math.max(0.55, item.canvas.w / item.canvas.h)) : 1.2;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPick}
      className="group relative flex min-h-[132px] flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/[0.04] p-4 text-start backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-purple-400/50 hover:bg-foreground/[0.07] hover:shadow-[0_0_30px_-4px_rgba(168,85,247,0.45)] disabled:pointer-events-none disabled:opacity-60"
    >
      <span aria-hidden className={`pointer-events-none absolute -end-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${item.accent} opacity-20 blur-2xl transition group-hover:opacity-40`} />
      <div className="relative flex items-start justify-between gap-2">
        <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${item.accent} text-xl shadow-[0_0_18px_rgba(168,85,247,0.45)] transition group-hover:scale-105`} aria-hidden>
          {busy ? <Loader2 className="h-5 w-5 animate-spin text-foreground" /> : item.emoji}
        </span>
        <span className="mt-1 h-7 rounded-[4px] border border-foreground/25 bg-foreground/5" style={{ width: `${Math.round(28 * ratio)}px` }} aria-hidden />
      </div>
      <span className="relative">
        <span className="block text-sm font-bold text-foreground">{item.name[lang]}</span>
        <span className="mt-0.5 block text-xs text-foreground/50" dir="auto">
          {item.canvas ? <CanvasSize canvas={item.canvas} lang={lang} /> : item.tag?.[lang]}
        </span>
      </span>
    </button>
  );
}

function CustomSize({ c, lang, busy, disabled, onCreate }: { c: ReturnType<typeof createCopy>; lang: Lang; busy: boolean; disabled: boolean; onCreate: (studio: StudioId, canvas: { w: number; h: number }) => void }) {
  const [w, setW] = useState("1080");
  const [h, setH] = useState("1080");
  const [studio, setStudio] = useState<StudioId>("apps");
  const canvas = cleanCanvas({ w: Number(w), h: Number(h) });
  const field = "mt-1 w-full rounded-xl border border-foreground/10 bg-black/30 px-3 py-2.5 text-base tabular-nums outline-none focus:border-purple-400/60 md:text-sm";
  return (
    <form
      className="mx-auto max-w-md space-y-4 rounded-2xl border border-foreground/10 bg-foreground/[0.04] p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (canvas) onCreate(studio, canvas);
      }}
    >
      <h3 className="font-display text-lg font-bold">{c.customTitle}</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm text-foreground/70">{c.width}
          <input dir="ltr" inputMode="numeric" value={w} onChange={(e) => setW(e.target.value.replace(/\D/g, ""))} className={field} />
        </label>
        <label className="text-sm text-foreground/70">{c.height}
          <input dir="ltr" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, ""))} className={field} />
        </label>
      </div>
      <p className={`text-xs ${canvas ? "text-foreground/45" : "text-amber-300"}`}>{fill(c.customHint, { min: CANVAS_MIN, max: CANVAS_MAX })}</p>
      <div>
        <div className="mb-1.5 text-sm text-foreground/70">{c.kind}</div>
        <div className="-mx-1 overflow-x-auto px-1 scrollbar-none">
          <SlidingPill label={c.kind} value={studio} onChange={setStudio} className="w-max" options={STUDIO_IDS.map((id) => ({ id, label: `${STUDIO_LABELS[id].emoji} ${STUDIO_LABELS[id][lang]}` }))} />
        </div>
      </div>
      <button type="submit" disabled={!canvas || disabled} className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 font-bold text-white shadow-[0_0_22px_rgba(168,85,247,.55)] disabled:opacity-45">
        {busy ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : c.createCustom}
      </button>
    </form>
  );
}
