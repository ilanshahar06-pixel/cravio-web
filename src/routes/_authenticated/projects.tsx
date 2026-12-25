import { AppHeader } from "@/components/AppHeader";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { deleteProject, listMyProjects } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { avatarFromMetadata } from "@/lib/prefs-core";
import { WelcomeOnboarding } from "@/components/WelcomeOnboarding";
import { useI18n } from "@/lib/i18n";
import { CopyrightMark } from "@/components/CopyrightMark";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { Sparkles, Search, X, Upload } from "lucide-react";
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
  // Real-time filter by name, case-insensitive.
  const visibleProjects = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase();
    if (!projects || !q) return projects;
    return projects.filter((p) => {
      const name = p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name;
      return name.toLocaleLowerCase().includes(q) || p.name.toLocaleLowerCase().includes(q);
    });
  }, [projects, searchQuery, t]);

  const [profileOpen, setProfileOpen] = useState(false);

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
  const [shortcut, setShortcut] = useState("Ctrl K");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setShortcut("⌘K");
  }, []);
  // ⌘K / Ctrl+K anywhere, or "/" when not typing, opens the new-creation window.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const typing =
        !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      const cmdK = (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "k";
      const slash = e.key === "/" && !e.metaKey && !e.ctrlKey && !typing;
      if (!cmdK && !slash) return;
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
              aria-keyshortcuts="Control+K Meta+K /"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-sm sm:text-base whitespace-nowrap bg-gradient-to-r from-purple-500 via-fuchsia-500 to-cyan-400 hover:opacity-95 text-white shadow-[0_0_24px_rgba(168,85,247,0.4)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {t("✨ יצירה חדשה")}
              <kbd
                className="hidden rounded-md border border-foreground/25 bg-black/20 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground/80 md:inline"
                dir="ltr"
              >
                {shortcut}
              </kbd>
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

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 rounded-2xl bg-foreground/[0.03] border border-foreground/5 animate-pulse"
              />
            ))}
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleProjects.map((p) => {
              const cover = brokenCovers.has(p.id) ? null : parseCover(p.cover_url);
              const thumb = brokenCovers.has(`thumb:${p.id}`) ? null : thumbnailOf(p.thumbnail_url);
              return (
                <div
                  key={p.id}
                  onClick={() => navigate({ to: "/build/$projectId", params: { projectId: p.id } })}
                  className="group relative cursor-pointer rounded-2xl border border-foreground/10 bg-[#120d1f]/70 hover:bg-[#120d1f]/95 p-4 transition-all duration-300 hover:border-purple-500/40 hover:shadow-[0_8px_30px_rgba(124,58,237,0.3)] backdrop-blur-xl flex flex-col justify-between"
                >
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
                  {cover ? (
                    <div className="relative mb-3 aspect-video" />
                  ) : thumb ? (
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
                  ) : p.code ? (
                    <CreationPreview id={p.id} name={p.name} code={p.code} updatedAt={p.updated_at} />
                  ) : (
                    <div className="mb-3 flex aspect-video items-center justify-center rounded-xl bg-purple-500/10 border border-purple-500/20 text-3xl">
                      ⚡
                    </div>
                  )}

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
                        <span className="rounded-full bg-purple-500/20 border border-purple-500/30 px-2 py-0.5 text-purple-300 text-[10px]">
                          {t("משותף")}
                        </span>
                      )}
                    </div>
                    <ProjectCardMenu
                      project={p}
                      displayName={p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name}
                      onDelete={(id) => delMut.mutate(id)}
                    />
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
