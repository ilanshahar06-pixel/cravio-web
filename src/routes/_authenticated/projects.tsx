import { AppHeader } from "@/components/AppHeader";
import { MenuSelect } from "@/components/ui/menu-select";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { deleteProject, listMyProjects } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { avatarFromMetadata } from "@/lib/prefs-core";
import { WelcomeOnboarding } from "@/components/WelcomeOnboarding";
import { useI18n } from "@/lib/i18n";
import { CopyrightMark } from "@/components/CopyrightMark";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { Sparkles, Search, X, Upload, Pin, Plus, LayoutGrid, List as ListIcon, ArrowUpDown, BarChart3, Play, ExternalLink } from "lucide-react";
import { PROJECT_CARD_COPY, looksLikeGame, pickCardArt, quickOpenTarget } from "@/lib/project-card";
import { CardFallbackArt } from "@/components/projects/CardFallbackArt";
import { QuickPlay } from "@/components/projects/QuickPlay";
import { STATS_COPY } from "@/lib/analytics/creation-stats";
import { useProjectOrganization } from "@/hooks/useProjectOrganization";
import { MAX_FOLDER_NAME, ORG_COPY, SORT_MODES, addFolder, folderLabel, folderOf, isPinned, moveTo, organize, pruneOrg, togglePin, type OrgFilter } from "@/lib/project-organization";
import { ImportProjectDialog } from "@/components/ImportProjectDialog";
import { getMyCredits } from "@/lib/credits.functions";
import { IMPORT_COPY } from "@/lib/project-import";
import { ProjectCardMenu } from "@/components/ProjectCardMenu";
import { thumbnailOf } from "@/lib/time-machine/thumbnail";
import { imageLooksBlank } from "@/lib/time-machine/thumbnail-upload";
import { parseCover } from "@/lib/covers";
import { CreateCreationModal } from "@/components/CreateCreationModal";
import { CreationPreview } from "@/components/projects/CreationPreview";
import { markOnboardedOnAccount, onboardedOnAccount } from "@/lib/account-sync";
import { welcomeDecision } from "@/lib/new-user-flow";
import type { Lang } from "@/lib/langs";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({ meta: [{ title: "היצירות שלי · Cravio" }] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { t, locale, lang, dir, setLang } = useI18n();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const listFn = useServerFn(listMyProjects);
  const deleteFn = useServerFn(deleteProject);

  const { data: projects, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => listFn(),
    // Coming back to the page shows the list from cache at once (changes invalidate it).
    staleTime: 60_000,
  });

  const [searchQuery, setSearchQuery] = useState("");
  // Covers whose picture fails to load fall back to the creation's own preview.
  const [brokenCovers, setBrokenCovers] = useState<Set<string>>(() => new Set());
  // Folders, pins, sort and view live on this device.
  const org = useProjectOrganization();
  const oc = ORG_COPY[lang] ?? ORG_COPY.en;
  const [filter, setFilter] = useState<OrgFilter>("all");
  const [addingFolder, setAddingFolder] = useState(false);
  const [folderDraft, setFolderDraft] = useState("");
  const shownName = (p: { name: string }) => (p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name);
  const folderChoices = org.state.folders.map((f) => ({ id: f.id, label: folderLabel(f, oc) }));
  // The page always opens at its top: on arrival, and again once the creations (and their live
  // previews) have rendered, unless the person has started scrolling by then.
  const movedByUser = useRef(false);
  useEffect(() => {
    const toTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    };
    toTop();
    const mark = () => { movedByUser.current = true; };
    const opts = { passive: true } as const;
    window.addEventListener("wheel", mark, opts);
    window.addEventListener("touchmove", mark, opts);
    window.addEventListener("keydown", mark);
    return () => {
      window.removeEventListener("wheel", mark);
      window.removeEventListener("touchmove", mark);
      window.removeEventListener("keydown", mark);
    };
  }, []);
  useEffect(() => {
    if (!projects || movedByUser.current) return;
    const ids = [0, 300, 1200].map((ms) =>
      window.setTimeout(() => {
        if (movedByUser.current) return;
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      }, ms),
    );
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [projects]);
  // A folder that was removed elsewhere falls back to All.
  useEffect(() => {
    if (filter.startsWith("folder:") && !org.state.folders.some((f) => `folder:${f.id}` === filter)) setFilter("all");
  }, [filter, org.state.folders]);
  // Creations deleted elsewhere are forgotten.
  useEffect(() => {
    if (!org.ready || !projects) return;
    const ids = projects.map((p) => p.id);
    if (pruneOrg(org.state, ids) !== org.state) org.update((s) => pruneOrg(s, ids));
  }, [org, projects]);
  function createFolder() {
    const r = addFolder(org.state, folderDraft, org.state.folders.filter((f) => f.preset).map((f) => folderLabel(f, oc)));
    if (r.problem) return void toast.error(oc.problems[r.problem]);
    org.update(() => r.state);
    setFolderDraft("");
    setAddingFolder(false);
    if (r.id) setFilter(`folder:${r.id}`);
  }
  // Real-time filter by name, case-insensitive; then the folder/pinned filter and the sort.
  const visibleProjects = useMemo(() => {
    if (!projects) return projects;
    const q = searchQuery.trim().toLocaleLowerCase();
    const named = !q
      ? projects
      : projects.filter((p) => shownName(p).toLocaleLowerCase().includes(q) || p.name.toLocaleLowerCase().includes(q));
    return organize(named, org.state, filter, shownName, locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, searchQuery, t, org.state, filter, locale]);
  const listView = org.state.view === "list";

  const [profileOpen, setProfileOpen] = useState(false);
  const pc = PROJECT_CARD_COPY[lang] ?? PROJECT_CARD_COPY.en;
  // A creation with ready code, played right here without the builder.
  const [playing, setPlaying] = useState<{ id: string; name: string; code: string } | null>(null);

  const account = useQuery({
    queryKey: ["home-account"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const authUser = data.user;
      if (!authUser) return null;
      const { data: profile } = await supabase
        .from("creator_profiles")
        .select("display_name")
        .eq("user_id", authUser.id)
        .maybeSingle();
      const metadata = authUser.user_metadata as {
        full_name?: unknown;
        name?: unknown;
        avatar_url?: unknown;
      };
      const fullName =
        typeof metadata.full_name === "string"
          ? metadata.full_name
          : typeof metadata.name === "string"
            ? metadata.name
            : "";
      return {
        id: authUser.id,
        name: profile?.display_name || fullName || authUser.email?.split("@")[0] || "יוצר",
        avatarUrl: avatarFromMetadata(metadata),
      };
    },
    staleTime: 30_000,
  });

  const [welcomeUser, setWelcomeUser] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      if (!u) return;
      // The welcome tour shows once per account, not once per device.
      const meta = u.user_metadata as Record<string, unknown> | undefined;
      const decision = welcomeDecision({
        accountOnboarded: onboardedOnAccount(u),
        legacyFlag: !!meta?.cravio_onboarding,
        deviceFlag: !!localStorage.getItem(`cravio_onboarded_${u.id}`),
      });
      if (decision === "skip") localStorage.setItem(`cravio_onboarded_${u.id}`, "1");
      else if (decision === "promote") markOnboardedOnAccount();
      else setWelcomeUser(u.id);
    });
  }, []);

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const creditsFn = useServerFn(getMyCredits);
  const { data: myCredits } = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn(), staleTime: 10_000 });
  // "/" when not typing opens the new-creation window (⌘K / Ctrl+K is the site-wide search).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const typing =
        !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      const slash = e.key === "/" && !e.metaKey && !e.ctrlKey && !typing;
      if (!slash) return;
      e.preventDefault();
      setCreateOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const delMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success(t("נמחק"));
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("משהו השתבש")),
  });

  const nextLang: Record<string, Lang> = {
    he: "en",
    en: "ar",
    ar: "ru",
    ru: "es",
    es: "he",
  };

  return (
    <div
      dir={dir}
      lang={lang}
      className="min-h-screen bg-[#07050d] text-foreground relative overflow-hidden pb-28"
    >
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-purple-600/15 blur-[100px]" />
        <div className="absolute top-1/2 -right-32 w-80 h-80 rounded-full bg-fuchsia-600/10 blur-[100px]" />
      </div>

      <AppHeader />

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl xl:max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-20">
        {/* Title on one side, search and the new-creation button on the other (stacked on phones). */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground mb-1 font-display">
              {t("היצירות שלי 🎨")}
            </h1>
            <p className="text-sm text-foreground/60">{t("בואו נבנה עוד משהו מגניב.")}</p>
            <Link to="/stats" className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground transition hover:text-foreground">
              <BarChart3 className="h-3.5 w-3.5 text-primary" /> {(STATS_COPY[lang] ?? STATS_COPY.en).link}
            </Link>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="group relative flex w-full items-center rounded-full border border-foreground/10 bg-[#120d1f]/60 shadow-[0_4px_20px_rgba(0,0,0,0.35)] backdrop-blur-xl transition focus-within:border-purple-500/50 focus-within:shadow-[0_0_24px_rgba(168,85,247,0.25)] sm:w-72">
              <Search className="pointer-events-none absolute start-3.5 h-4 w-4 text-foreground/40 transition group-focus-within:text-purple-300" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSearchQuery("");
                }}
                placeholder={t("חיפוש יצירות...")}
                aria-label={t("חיפוש יצירות...")}
                className="w-full appearance-none bg-transparent py-2.5 pe-10 ps-10 text-sm text-foreground outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t("נקה חיפוש")}
                  title={t("נקה חיפוש")}
                  className="absolute end-2 grid h-7 w-7 place-items-center rounded-full text-foreground/50 transition hover:bg-foreground/10 hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              onClick={() => setCreateOpen(true)}
              aria-keyshortcuts="/"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-sm sm:text-base whitespace-nowrap bg-gradient-to-r from-purple-500 via-fuchsia-500 to-cyan-400 hover:opacity-95 text-white shadow-[0_0_24px_rgba(168,85,247,0.4)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {t("✨ יצירה חדשה")}
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-foreground/15 bg-foreground/5 px-4 py-2.5 text-sm font-semibold text-foreground/85 transition hover:border-purple-400/50 hover:bg-foreground/10 sm:w-auto"
            >
              <Upload className="h-4 w-4" />
              {IMPORT_COPY[lang].button}
            </button>
          </div>
        </div>

        {/* Filters (wrap on phones), then sort and grid/list. */}
        {projects && projects.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" aria-label={oc.filters} className="flex min-w-0 flex-wrap items-center gap-1.5">
              {([["all", oc.all], ["pinned", oc.pinned], ...folderChoices.map((f) => [`folder:${f.id}`, f.label])] as [OrgFilter, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={filter === id}
                  onClick={() => setFilter(id)}
                  className={`inline-flex max-w-[11rem] items-center gap-1 truncate rounded-full border px-3 py-1.5 text-xs font-semibold transition ${filter === id ? "border-primary/60 bg-primary/15 text-foreground" : "border-foreground/10 bg-foreground/[0.04] text-foreground/70 hover:bg-foreground/[0.08]"}`}
                >
                  {id === "pinned" && <Pin className="h-3 w-3 shrink-0" />}
                  <span className="truncate">{label}</span>
                </button>
              ))}
              {addingFolder ? (
                <form
                  className="inline-flex items-center gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    createFolder();
                  }}
                >
                  <input
                    autoFocus
                    value={folderDraft}
                    maxLength={MAX_FOLDER_NAME}
                    onChange={(e) => setFolderDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && setAddingFolder(false)}
                    aria-label={oc.folderName}
                    placeholder={oc.folderName}
                    className="w-32 rounded-full border border-foreground/15 bg-foreground/[0.05] px-3 py-1.5 text-base text-foreground outline-none focus:border-primary/60 sm:text-xs"
                  />
                  <button type="submit" className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">{oc.create}</button>
                  <button type="button" onClick={() => setAddingFolder(false)} aria-label={oc.cancel} className="grid h-7 w-7 place-items-center rounded-full text-foreground/60 hover:bg-foreground/10">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingFolder(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-foreground/20 px-3 py-1.5 text-xs font-semibold text-foreground/70 hover:border-primary/50 hover:text-foreground"
                >
                  <Plus className="h-3 w-3" /> {oc.addFolder}
                </button>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <MenuSelect
                label={oc.sort}
                value={org.state.sort}
                onChange={(m) => org.update((st) => ({ ...st, sort: m }))}
                options={SORT_MODES.map((m) => ({ value: m, label: oc.sorts[m] }))}
                icon={<ArrowUpDown aria-hidden className="h-3.5 w-3.5 shrink-0 text-foreground/50" />}
                className="h-8 gap-1.5 rounded-full border-foreground/10 bg-foreground/[0.04] px-3 text-xs font-semibold"
              />
              <div className="inline-flex rounded-full border border-foreground/10 bg-foreground/[0.04] p-0.5" role="group">
                {([["grid", LayoutGrid, oc.grid], ["list", ListIcon, oc.list]] as const).map(([v, Icon, label]) => (
                  <button
                    key={v}
                    type="button"
                    aria-label={label}
                    title={label}
                    aria-pressed={org.state.view === v}
                    onClick={() => org.update((st) => ({ ...st, view: v }))}
                    className={`grid h-7 w-7 place-items-center rounded-full transition ${org.state.view === v ? "bg-primary text-primary-foreground" : "text-foreground/60 hover:text-foreground"}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 rounded-2xl bg-foreground/[0.03] border border-foreground/5 animate-pulse"
              />
            ))}
          </div>
        ) : projects && projects.length > 0 && visibleProjects && visibleProjects.length === 0 && !searchQuery.trim() ? (
          <div className="rounded-2xl border border-dashed border-foreground/15 p-10 text-center">
            <p className="mb-4 text-sm text-foreground/60">{filter === "pinned" ? oc.emptyPinned : oc.emptyFolder}</p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="rounded-xl border border-foreground/15 bg-foreground/[0.06] px-5 py-2.5 text-sm font-bold text-foreground transition hover:border-purple-500/50"
            >
              {oc.all}
            </button>
          </div>
        ) : projects && projects.length > 0 && visibleProjects && visibleProjects.length === 0 ? (
          <div className="rounded-2xl border border-foreground/10 bg-[#120d1f]/60 p-10 text-center backdrop-blur-xl">
            <Search className="mx-auto mb-3 h-8 w-8 text-foreground/30" />
            <p className="mb-4 text-base text-foreground/60">{t("לא נמצאו יצירות בשם הזה")}</p>
            <button
              onClick={() => setSearchQuery("")}
              className="px-5 py-2.5 rounded-xl border border-foreground/15 bg-foreground/[0.06] text-sm font-bold text-foreground transition hover:border-purple-500/50 hover:bg-purple-500/15"
            >
              {t("נקה חיפוש")}
            </button>
          </div>
        ) : visibleProjects && visibleProjects.length > 0 ? (
          <div className={listView ? "grid grid-cols-1 gap-3 min-w-0" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}>
            {visibleProjects.map((p) => {
              const cover = brokenCovers.has(p.id) ? null : parseCover(p.cover_url);
              const thumb = brokenCovers.has(`thumb:${p.id}`) ? null : thumbnailOf(p.thumbnail_url);
              const pinned = isPinned(org.state, p.id);
              const art = pickCardArt({ cover: !!cover, thumb: !!thumb, thumbBroken: brokenCovers.has(`thumb:${p.id}`), code: p.code });
              const quick = quickOpenTarget(p);
              const quickLabel = looksLikeGame(p.code) ? pc.play : pc.open;
              const displayName = p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name;
              const playButton =
                quick?.kind === "published" ? (
                  <Link
                    to="/p/$publishSlug"
                    params={{ publishSlug: quick.slug }}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-3 py-1 text-[11px] font-bold text-white shadow-[0_0_12px_rgba(168,85,247,0.35)] transition hover:opacity-90"
                  >
                    <Play className="h-3 w-3 fill-current" /> {quickLabel}
                  </Link>
                ) : quick?.kind === "local" && p.code ? (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setPlaying({ id: p.id, name: shownName(p), code: p.code! }); }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-3 py-1 text-[11px] font-bold text-white shadow-[0_0_12px_rgba(168,85,247,0.35)] transition hover:opacity-90"
                  >
                    {looksLikeGame(p.code) ? <Play className="h-3 w-3 fill-current" /> : <ExternalLink className="h-3 w-3" />} {quickLabel}
                  </button>
                ) : null;
              const cardMenu = (
                <ProjectCardMenu
                  project={p}
                  displayName={displayName}
                  onDelete={(id) => delMut.mutate(id)}
                  organize={{
                    pinned,
                    folderId: folderOf(org.state, p.id),
                    folders: folderChoices,
                    labels: { pin: oc.pin, unpin: oc.unpin, moveTo: oc.moveTo, noFolder: oc.noFolder },
                    onTogglePin: () => org.update((st) => togglePin(st, p.id)),
                    onMove: (f) => org.update((st) => moveTo(st, p.id, f)),
                  }}
                />
              );
              if (listView) {
                // List view: one low row. Picture, name and date at the start; badge, Play and ••• at the end.
                const smallPic = cover?.kind === "image" ? cover.url : thumb;
                return (
                  <div
                    key={p.id}
                    onClick={() => navigate({ to: "/build/$projectId", params: { projectId: p.id } })}
                    className={`group relative flex h-[68px] min-w-0 max-w-full cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border border-foreground/10 bg-card/70 px-2.5 backdrop-blur-xl transition hover:border-purple-500/40 hover:bg-card ${pinned ? "ring-1 ring-primary/40" : ""}`}
                  >
                    <span aria-hidden className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-foreground/10 bg-[#0e0919]">
                      {smallPic ? (
                        <img
                          src={smallPic}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenCovers((prev) => new Set(prev).add(cover?.kind === "image" ? p.id : `thumb:${p.id}`))}
                          className="h-full w-full object-cover"
                        />
                      ) : cover?.kind === "gradient" ? (
                        <span className="block h-full w-full" style={{ background: cover.css }} />
                      ) : art === "live" && p.code ? (
                        // The creation itself, small and still: no clicks, no focus (the preview is inert).
                        <span className="pointer-events-none absolute inset-0 [&>*]:!mb-0 [&>*]:h-full [&>*]:!aspect-auto [&>*]:rounded-none [&>*]:border-0">
                          <CreationPreview id={p.id} name={p.name} code={p.code} updatedAt={p.updated_at} />
                        </span>
                      ) : (
                        <span className="absolute inset-0 [&>*]:!mb-0 [&>*]:h-full [&>*]:!aspect-auto [&>*]:rounded-none [&>*]:border-0 [&_span]:scale-75"><CardFallbackArt id={p.id} name={shownName(p)} compact /></span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-foreground">
                        {pinned && <Pin aria-label={oc.pinnedBadge} className="h-3 w-3 shrink-0 text-primary" />}
                        <span className="truncate" dir="auto">{displayName}</span>
                      </h3>
                      <p className="truncate text-xs text-muted-foreground">
                        {t("עודכן")} {new Date(p.updated_at).toLocaleDateString(locale)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {p.is_published && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 hidden sm:inline-flex dark:text-emerald-300">
                          {t("מפורסם")}
                        </span>
                      )}
                      {playButton}
                      {cardMenu}
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={p.id}
                  onClick={() => navigate({ to: "/build/$projectId", params: { projectId: p.id } })}
                  className={`group relative cursor-pointer rounded-2xl border border-foreground/10 bg-[#120d1f]/70 hover:bg-[#120d1f]/95 p-4 transition-all duration-300 hover:border-purple-500/40 hover:shadow-[0_8px_30px_rgba(124,58,237,0.3)] backdrop-blur-xl flex ${listView ? "flex-row items-center gap-3 sm:gap-4" : "flex-col justify-between"} ${pinned ? "ring-1 ring-primary/40" : ""}`}
                >
                  {pinned && (
                    <span className="absolute -top-2 start-3 z-10 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow">
                      <Pin className="h-3 w-3" /> {oc.pinnedBadge}
                    </span>
                  )}
                  {/* A cover fills the card behind a dark glass gradient. */}
                  {cover && (
                    <div
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                      aria-hidden
                    >
                      {cover.kind === "image" ? (
                        <img
                          src={cover.url}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenCovers((prev) => new Set(prev).add(p.id))}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="h-full w-full" style={{ background: cover.css }} />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0e0919] via-[#0e0919]/45 to-transparent" />
                    </div>
                  )}
                  {/* Live Preview Screen */}
                  <div className={listView ? "relative w-28 shrink-0 sm:w-40 [&>*]:!mb-0" : "contents"}>
                  {art === "cover" ? (
                    <div className="relative mb-3 aspect-video" />
                  ) : art === "thumb" && thumb ? (
                    <div className="relative mb-3 aspect-video overflow-hidden rounded-xl border border-foreground/10 bg-[#0e0919] shadow-inner">
                      <img
                        src={thumb}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        crossOrigin="anonymous"
                        onError={() => setBrokenCovers((prev) => new Set(prev).add(`thumb:${p.id}`))}
                        // An old black-canvas picture is dropped: the card shows the creation and takes a new one.
                        onLoad={(e) => { if (imageLooksBlank(e.currentTarget)) setBrokenCovers((prev) => new Set(prev).add(`thumb:${p.id}`)); }}
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  ) : art === "live" && p.code ? (
                    <CreationPreview id={p.id} name={p.name} code={p.code} updatedAt={p.updated_at} />
                  ) : (
                    // No picture, or one that failed to load or came out black: a designed card instead.
                    <CardFallbackArt id={p.id} name={shownName(p)} compact={listView} />
                  )}
                  </div>

                  <div className={listView ? "relative min-w-0 flex-1" : "contents"}>
                  <div className="relative">
                    <h3 className="font-bold text-base text-foreground mb-1 group-hover:text-purple-300 transition-colors line-clamp-1">
                      {p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name}
                    </h3>
                    <p className="text-xs text-foreground/50 mb-3">
                      {t("עודכן")} {new Date(p.updated_at).toLocaleDateString(locale)}
                    </p>
                  </div>

                  <div className="relative flex items-center justify-between pt-2 border-t border-foreground/5 text-[11px] text-foreground/40">
                    <div className="flex gap-1.5">
                      {p.is_published && (
                        <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-emerald-300 text-[10px]">
                          {t("מפורסם")}
                        </span>
                      )}
                      {p.share_permission !== "none" && (
                        <span className="rounded-full bg-purple-500/20 border border-purple-500/30 px-2 py-0.5 text-purple-700 dark:text-purple-300 text-[10px]">
                          {t("משותף")}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                    {quick?.kind === "published" ? (
                      <Link
                        to="/p/$publishSlug"
                        params={{ publishSlug: quick.slug }}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-3 py-1 text-[11px] font-bold text-white shadow-[0_0_12px_rgba(168,85,247,0.35)] transition hover:opacity-90"
                      >
                        <Play className="h-3 w-3 fill-current" /> {quickLabel}
                      </Link>
                    ) : quick?.kind === "local" && p.code ? (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setPlaying({ id: p.id, name: shownName(p), code: p.code! }); }}
                        className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-3 py-1 text-[11px] font-bold text-white shadow-[0_0_12px_rgba(168,85,247,0.35)] transition hover:opacity-90"
                      >
                        {looksLikeGame(p.code) ? <Play className="h-3 w-3 fill-current" /> : <ExternalLink className="h-3 w-3" />} {quickLabel}
                      </button>
                    ) : null}
                    <ProjectCardMenu
                      project={p}
                      displayName={p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name}
                      onDelete={(id) => delMut.mutate(id)}
                      organize={{
                        pinned,
                        folderId: folderOf(org.state, p.id),
                        folders: folderChoices,
                        labels: { pin: oc.pin, unpin: oc.unpin, moveTo: oc.moveTo, noFolder: oc.noFolder },
                        onTogglePin: () => org.update((st) => togglePin(st, p.id)),
                        onMove: (f) => org.update((st) => moveTo(st, p.id, f)),
                      }}
                    />
                    </div>
                  </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-foreground/10 p-12 text-center bg-foreground/[0.01]">
            <div className="text-5xl mb-3">🌱</div>
            <p className="text-foreground/60 text-base mb-4">{t("עדיין אין יצירות. בואו נתחיל!")}</p>
            <button
              onClick={() => setCreateOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm"
            >
              {t("צור יצירה ראשונה")}
            </button>
          </div>
        )}
      </main>

      {playing && (
        <QuickPlay
          name={playing.name}
          code={playing.code}
          dir={dir === "rtl" ? "rtl" : "ltr"}
          labels={{ close: pc.close, edit: pc.edit }}
          onClose={() => setPlaying(null)}
          onEdit={() => { const id = playing.id; setPlaying(null); navigate({ to: "/build/$projectId", params: { projectId: id } }); }}
        />
      )}
      <CreateCreationModal open={createOpen} onOpenChange={setCreateOpen} />
      <ImportProjectDialog open={importOpen} onClose={() => setImportOpen(false)} isPro={myCredits?.isPro === true} />

      {welcomeUser && (
        <WelcomeOnboarding userId={welcomeUser} onDone={() => setWelcomeUser(null)} />
      )}

      {profileOpen && account.data && (
        <CreatorProfileCard
          creatorId={account.data.id}
          onClose={() => setProfileOpen(false)}
          onPlay={() => navigate({ to: "/arcade" })}
        />
      )}

      <footer className="border-t border-foreground/5 py-6 text-center text-xs text-foreground/40">
        <CopyrightMark />
      </footer>
    </div>
  );
}
