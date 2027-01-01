import { useEffect, useMemo, useRef, useState } from "react";
import { SITE_ORIGIN } from "@/lib/share-page";
import { useScrollFades } from "@/hooks/useScrollFades";
import { useEscape } from "@/hooks/useEscape";
import { MenuSelect } from "@/components/ui/menu-select";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  ExternalLink,
  Github,
  Globe2,
  Loader2,
  Play,
  Users,
  Search,
  Sparkles,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { TOOLS_COPY } from "@/lib/tools/copy";
import { SFX_CATEGORIES, SFX_EMOJI, SFX_IDS, findSfx, sfxName, sfxRuntime, sfxUi, sfxWirePrompt, type SfxCategory, type SfxId } from "@/lib/tools/sfx";
import { roomCode, roomUrl, roomWirePrompt } from "@/lib/tools/room";
import { hasScript } from "@/lib/tools/inject";
import { applyTool, generateAiSfx, listMyAiSfx } from "@/lib/tools.functions";
import { AI_SFX_COST, AI_SFX_DURATIONS, MAX_AI_SFX_PROMPT, aiSfxCopy, aiSfxErrorText, type AiSfx, type AiSfxDuration } from "@/lib/tools/ai-sfx";
import { githubLinkRepo, githubStatus, githubSyncNow } from "@/lib/github.functions";
import { QrCode } from "@/components/QrCode";
import { ALIVE_COPY, ALIVE_MODES, aliveBuildPrompt } from "@/lib/tools/make-alive";

export type ToolsTab = "alive" | "sfx" | "room" | "world" | "github";
type ToolSpec = { tool: "sfx"; sfx: SfxId[]; ai?: AiSfx[] } | { tool: "world" } | { tool: "room" };
type P = {
  id: string;
  name: string;
  code: string;
  is_published: boolean;
  publish_slug: string | null;
};

/** Plays a preview with the same runtime the game gets. */
function previewSfx(id: SfxId) {
  const w = window as unknown as { CravioSFX?: { play: (n: string) => void; names: string[] } };
  if (!w.CravioSFX || w.CravioSFX.names.length < SFX_IDS.length)
    new Function(sfxRuntime(SFX_IDS))();
  w.CravioSFX?.play(id);
}

export function ToolsDialog({
  project,
  initial = "sfx",
  onClose,
  onWire,
}: {
  project: P;
  initial?: ToolsTab;
  onClose: () => void;
  onWire: (prompt: string) => void;
}) {
  const { lang, dir } = useI18n();
  const c = TOOLS_COPY[lang];
  const [tab, setTab] = useState<ToolsTab>(initial);
  useEscape(true, onClose);
  const bodyRef = useRef<HTMLDivElement>(null);
  useScrollFades(bodyRef, "y", [tab]);
  const qc = useQueryClient();
  const applyFn = useServerFn(applyTool);
  const apply = useMutation({
    mutationFn: (spec: ToolSpec) => applyFn({ data: { id: project.id, spec } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["project", project.id] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const ac = ALIVE_COPY[lang];
  const tabs: [ToolsTab, typeof Volume2, string][] = [
    ["alive", Sparkles, ac.tab],
    ["sfx", Volume2, c.sfxTitle],
    ["room", Users, c.roomTitle],
    ["world", Globe2, c.worldTitle],
    ["github", Github, c.githubTitle],
  ];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={c.tools}
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-purple-500/40 bg-[#0e0919]/95 text-white shadow-[0_0_50px_-8px_rgba(168,85,247,.55)] sm:rounded-3xl"
      >
        {/* One scroll only: the title and tabs stay put, the body scrolls. */}
        <div className="shrink-0 px-5 pt-5">
        <button
          onClick={onClose}
          aria-label={c.close}
          className="absolute end-3 top-3 rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
        <h2 className="pe-8 font-display text-xl">🧰 {c.tools}</h2>
        <div className="mt-3 flex flex-wrap gap-1 pb-1" role="tablist">
          {tabs.map(([id, Icon, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${tab === id ? "bg-purple-600 shadow-[0_0_14px_-3px_rgba(168,85,247,.9)]" : "bg-white/5 text-white/70 hover:bg-white/10"}`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
        </div>
        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 pb-5 pt-4">
          {tab === "alive" && (
            <section aria-label={ac.title}>
              <h3 className="font-display text-lg">✨ {ac.title}</h3>
              <p className="mt-1 text-sm text-white/65">{ac.sub}</p>
              <div className="mt-3 grid gap-2">
                {ALIVE_MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      onWire(aliveBuildPrompt(m));
                      onClose();
                    }}
                    className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-start transition hover:border-cyan-400/40 hover:bg-white/[0.08]"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-600/60 to-cyan-500/50 text-2xl shadow-[0_0_16px_-4px_rgba(168,85,247,.8)]">{ac.modes[m].emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{ac.modes[m].name}</span>
                      <span className="block text-xs text-white/60">{ac.modes[m].hint}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-3 py-1 text-xs font-semibold opacity-90 group-hover:opacity-100">{ac.go}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {tab === "sfx" && (
            <SfxPanel
              project={project}
              busy={apply.isPending}
              onAdd={(ids, ai) =>
                apply.mutate(
                  { tool: "sfx", sfx: ids, ai },
                  {
                    onSuccess: () => {
                      toast.success(c.sfxAdded);
                      onWire(sfxWirePrompt(ids, ai));
                      onClose();
                    },
                  },
                )
              }
            />
          )}
          {tab === "room" && (
            <RoomPanel
              project={project}
              busy={apply.isPending}
              onTeach={() =>
                apply.mutate(
                  { tool: "room" },
                  {
                    onSuccess: () => {
                      onWire(roomWirePrompt());
                      onClose();
                    },
                  },
                )
              }
            />
          )}
          {tab === "world" && (
            <section>
              <p className="text-sm text-white/70">{c.worldSub}</p>
              {hasScript(project.code, "cravio-world") && (
                <p className="mt-2 flex items-center gap-1 text-xs text-emerald-300">
                  <Check size={13} /> {c.worldDone}
                </p>
              )}
              <button
                disabled={apply.isPending || !project.code}
                onClick={() =>
                  apply.mutate({ tool: "world" }, { onSuccess: () => toast.success(c.worldDone) })
                }
                className="mt-4 flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                {apply.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> {c.working}
                  </>
                ) : (
                  <>
                    <Globe2 size={16} /> {c.worldButton}
                  </>
                )}
              </button>
            </section>
          )}
          {tab === "github" && <GithubPanel project={project} />}
        </div>
      </div>
    </div>
  );
}

function SfxPanel({
  project,
  busy,
  onAdd,
}: {
  project: P;
  busy: boolean;
  onAdd: (ids: SfxId[], ai: AiSfx[]) => void;
}) {
  const { lang } = useI18n();
  const c = TOOLS_COPY[lang];
  const u = sfxUi(lang);
  const ac = aiSfxCopy(lang);
  // AI sounds: made from a description, kept in the person's library.
  const listFn = useServerFn(listMyAiSfx);
  const genFn = useServerFn(generateAiSfx);
  const qc = useQueryClient();
  const { data: mine = [] } = useQuery({ queryKey: ["my-ai-sfx"], queryFn: () => listFn(), staleTime: 60_000 });
  const [aiPicked, setAiPicked] = useState<string[]>([]);
  const [desc, setDesc] = useState("");
  const [seconds, setSeconds] = useState<AiSfxDuration>(0);
  const [playing, setPlaying] = useState<HTMLAudioElement | null>(null);
  const listen = (url: string) => {
    playing?.pause();
    const a = new Audio(url);
    setPlaying(a);
    void a.play().catch(() => {});
  };
  const gen = useMutation({
    mutationFn: () => genFn({ data: { prompt: desc.trim(), seconds } }),
    onSuccess: ({ sfx, made }) => {
      qc.setQueryData<AiSfx[]>(["my-ai-sfx"], (cur = []) => [sfx, ...cur.filter((x) => x.id !== sfx.id)]);
      setAiPicked((p) => (p.includes(sfx.id) ? p : [...p, sfx.id]));
      if (made) void qc.invalidateQueries({ queryKey: ["my-credits"] });
      toast.success(made ? ac.made : `${ac.made} · ${ac.free}`);
      listen(sfx.url);
      setDesc("");
    },
    onError: (e) => {
      const msg = e instanceof Error ? e.message : undefined;
      toast.error(aiSfxErrorText(lang, msg) ?? msg ?? ac.errors.SFX_FAILED);
    },
  });
  const pickedAi = mine.filter((x) => aiPicked.includes(x.id));
  const [picked, setPicked] = useState<SfxId[]>(["jump", "laser", "coin", "fanfare"]);
  const [cat, setCat] = useState<SfxCategory | "all">("all");
  const [query, setQuery] = useState("");
  const shown = useMemo(() => findSfx(query, cat), [query, cat]);
  const toggle = (id: SfxId) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${on ? "border-cyan-400/60 bg-cyan-500/15 text-white shadow-[0_0_12px_rgba(34,211,238,.35)]" : "border-white/10 bg-white/[0.03] text-white/65 hover:bg-white/10 hover:text-white"}`;
  return (
    <section>
      <div className="rounded-2xl border border-purple-400/25 bg-gradient-to-br from-purple-600/10 to-cyan-500/5 p-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Sparkles className="h-4 w-4 text-purple-700 dark:text-purple-300" aria-hidden /> {ac.title}
        </div>
        <p className="mt-0.5 text-xs text-white/55">{ac.sub}</p>
        <form
          className="mt-2 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (desc.trim().length >= 2 && !gen.isPending) gen.mutate();
          }}
        >
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            maxLength={MAX_AI_SFX_PROMPT}
            placeholder={ac.placeholder}
            aria-label={ac.title}
            className="h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white placeholder:text-muted-foreground/80 focus:border-purple-400/50 focus:outline-none"
          />
          <div className="flex gap-2">
            <MenuSelect
              label={ac.length}
              value={String(seconds)}
              onChange={(v) => setSeconds(Number(v) as AiSfxDuration)}
              options={AI_SFX_DURATIONS.map((n) => ({ value: String(n), label: n === 0 ? ac.auto : <span dir="ltr">{n}s</span> }))}
              className="h-10 w-auto shrink-0 border-white/10 bg-black/30 px-3 text-white"
            />
            <button
              type="submit"
              disabled={gen.isPending || desc.trim().length < 2}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 text-sm font-bold text-white shadow-[0_0_16px_rgba(124,58,237,.4)] disabled:opacity-50 sm:flex-none"
            >
              {gen.isPending ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
              {gen.isPending ? ac.creating : ac.create}
            </button>
          </div>
        </form>
        <p className="mt-1.5 text-[11px] text-white/40">{ac.cost.replace("{n}", String(AI_SFX_COST))}</p>
        {mine.length > 0 && (
          <>
            <div className="mt-2 text-xs font-semibold text-white/60">{ac.mine}</div>
            <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {mine.map((x) => {
                const on = aiPicked.includes(x.id);
                return (
                  <div
                    key={x.id}
                    className={`flex items-center gap-1.5 rounded-xl border p-1.5 transition ${on ? "border-purple-400/60 bg-purple-500/15" : "border-white/10 bg-white/[0.03] hover:border-white/20"}`}
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setAiPicked((p) => (on ? p.filter((y) => y !== x.id) : [...p, x.id]))}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-start"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden />
                      <span dir="auto" className="truncate text-xs font-semibold">{x.prompt}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => listen(x.url)}
                      aria-label={`▶ ${x.prompt}`}
                      title={`▶ ${x.prompt}`}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"
                    >
                      <Play size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-sm text-white/70">{c.sfxSub}</p>
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={u.search}
          aria-label={u.search}
          className="h-10 w-full rounded-xl border border-white/10 bg-black/30 ps-9 pe-3 text-sm text-white placeholder:text-muted-foreground/80 focus:border-purple-400/50 focus:outline-none"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 pb-1">
        <button type="button" className={chip(cat === "all")} aria-pressed={cat === "all"} onClick={() => setCat("all")}>
          {u.all} · {SFX_IDS.length}
        </button>
        {SFX_CATEGORIES.map((k) => (
          <button key={k} type="button" className={chip(cat === k)} aria-pressed={cat === k} onClick={() => setCat(k)}>
            {u.cats[k]}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-white/55">
        <span>{u.selected.replace("{n}", String(picked.length + pickedAi.length))}</span>
        <span className="flex gap-1">
          {shown.length > 0 && (
            <button
              type="button"
              className="rounded-lg px-2 py-1 hover:bg-white/10 hover:text-white"
              onClick={() => setPicked((p) => [...new Set([...p, ...shown])])}
            >
              {u.selectAll}
            </button>
          )}
          {picked.length > 0 && (
            <button type="button" className="rounded-lg px-2 py-1 hover:bg-white/10 hover:text-white" onClick={() => setPicked([])}>
              {u.clear}
            </button>
          )}
        </span>
      </div>
      {shown.length === 0 ? (
        <p className="mt-3 rounded-xl bg-white/[0.03] p-4 text-center text-sm text-white/50">{u.none}</p>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {shown.map((id) => {
            const on = picked.includes(id);
            const name = sfxName(id, lang);
            return (
              <div
                key={id}
                className={`flex items-center gap-1.5 rounded-xl border p-1.5 transition ${on ? "border-cyan-400/60 bg-cyan-500/10" : "border-white/10 bg-white/[0.03] hover:border-white/20"}`}
              >
                <button
                  type="button"
                  onClick={() => toggle(id)}
                  aria-pressed={on}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-start"
                >
                  <span className="text-lg leading-none">{SFX_EMOJI[id]}</span>
                  <span className="truncate text-xs font-semibold">{name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => previewSfx(id)}
                  aria-label={`▶ ${name}`}
                  title={`▶ ${name}`}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"
                >
                  <Play size={12} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <button
        disabled={busy || !project.code}
        onClick={() => (picked.length || pickedAi.length ? onAdd(picked, pickedAi) : toast.error(c.sfxPick))}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold disabled:opacity-50"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Volume2 size={16} />} {c.sfxAdd}
      </button>
    </section>
  );
}

function RoomPanel({ project, busy, onTeach }: { project: P; busy: boolean; onTeach: () => void }) {
  const { lang } = useI18n();
  const c = TOOLS_COPY[lang];
  const [code] = useState(() => roomCode());
  const url = useMemo(
    () =>
      project.publish_slug
        ? roomUrl(SITE_ORIGIN, project.publish_slug, code)
        : "",
    [project.publish_slug, code],
  );
  const ready = hasScript(project.code, "cravio-room");
  return (
    <section>
      <p className="text-sm text-white/70">{c.roomSub}</p>
      {!project.is_published || !url ? (
        <p className="mt-3 rounded-xl bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
          {c.roomNeedsPublish}
        </p>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl bg-white/[0.04] p-4">
          <QrCode value={url} size={150} />
          <p className="font-mono text-2xl tracking-[0.3em] text-cyan-200">{code}</p>
          <div className="flex w-full gap-2">
            <input
              readOnly
              value={url}
              dir="ltr"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs"
            />
            <button
              onClick={() => {
                void navigator.clipboard.writeText(url);
                toast.success(c.roomCopied);
              }}
              className="shrink-0 rounded-xl bg-purple-600 px-3 text-xs"
            >
              <Copy size={14} />
            </button>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="grid shrink-0 place-items-center rounded-xl bg-white/10 px-3"
            >
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      )}
      <div className="mt-4 rounded-2xl border border-white/10 p-3">
        <p className="text-xs text-white/60">{c.roomTeachHint}</p>
        {ready && (
          <p className="mt-1 flex items-center gap-1 text-xs text-emerald-300">
            <Check size={13} /> CravioRoom
          </p>
        )}
        <button
          disabled={busy || !project.code}
          onClick={onTeach}
          className="mt-2 flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20 disabled:opacity-50"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Users size={15} />}{" "}
          {c.roomTeach}
        </button>
      </div>
    </section>
  );
}

function GithubPanel({ project }: { project: P }) {
  const { lang } = useI18n();
  const c = TOOLS_COPY[lang];
  const statusFn = useServerFn(githubStatus);
  const linkFn = useServerFn(githubLinkRepo);
  const syncFn = useServerFn(githubSyncNow);
  const status = useQuery({
    queryKey: ["github", project.id],
    queryFn: () => statusFn({ data: { projectId: project.id } }),
  });
  const [repo, setRepo] = useState("");
  const link = useMutation({
    mutationFn: (r: string | null) => linkFn({ data: { projectId: project.id, repo: r } }),
    onSuccess: (r) => {
      void status.refetch();
      if (r.url) toast.success(c.githubSynced);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const sync = useMutation({
    mutationFn: () => syncFn({ data: { projectId: project.id } }),
    onSuccess: () => toast.success(c.githubSynced),
    onError: (e: Error) => toast.error(e.message),
  });
  useEffect(() => {
    const first = status.data && status.data.configured ? status.data.repos[0] : undefined;
    if (first && !repo) setRepo(first);
  }, [status.data, repo]);
  const s = status.data;
  return (
    <section>
      <p className="text-sm text-white/70">{c.githubSub}</p>
      {status.isPending ? (
        <Loader2 className="mt-4 animate-spin text-purple-700 dark:text-purple-300" />
      ) : !s || !s.configured ? (
        <p className="mt-3 rounded-xl bg-white/5 px-3 py-2 text-sm text-white/60">
          {c.githubNotConfigured}
        </p>
      ) : s.linked ? (
        <div className="mt-3 space-y-3">
          <p className="flex items-center gap-2 text-sm">
            <Github size={16} /> {c.githubLinked}{" "}
            <a
              className="font-mono text-cyan-300 underline"
              href={`https://github.com/${s.linked}`}
              target="_blank"
              rel="noreferrer"
            >
              {s.linked}
            </a>
          </p>
          <p className="text-xs text-white/50">{c.githubAuto}</p>
          <div className="flex gap-2">
            <button
              onClick={() => sync.mutate()}
              disabled={sync.isPending}
              className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {sync.isPending ? <Loader2 size={15} className="animate-spin" /> : c.githubSyncNow}
            </button>
            <button
              onClick={() => link.mutate(null)}
              className="rounded-xl bg-white/10 px-4 py-2 text-sm"
            >
              {c.githubUnlink}
            </button>
          </div>
        </div>
      ) : !s.installed || s.repos.length === 0 ? (
        <a
          href={s.installUrl}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-black"
        >
          <Github size={16} /> {c.githubConnect}
        </a>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <MenuSelect
            label={c.githubPickRepo}
            value={repo}
            onChange={setRepo}
            options={s.repos.map((r) => ({ value: r, label: <span dir="ltr">{r}</span> }))}
            className="min-w-0 flex-1 border-white/10 bg-black/40 text-white"
          />
          <button
            disabled={!repo || link.isPending}
            onClick={() => link.mutate(repo)}
            className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {link.isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
          </button>
          <a href={s.installUrl} className="text-xs text-white/50 underline">
            {c.githubConnect}
          </a>
        </div>
      )}
    </section>
  );
}
