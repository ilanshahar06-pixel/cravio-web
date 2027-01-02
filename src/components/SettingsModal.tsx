// Settings as a list first: every subject is a row, and pressing one opens its own page with a way back.
import { InviteButton } from "@/components/referral/InviteHost";
import { useScrollFades } from "@/hooks/useScrollFades";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Accessibility, AudioLines, Bell, Brain, ChevronLeft, ChevronRight, Crown, Globe, House, Info, LockKeyhole, Palette, Settings,
  ShieldCheck, UserRound, Volume2, Wand2, type LucideIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { langMeta } from "@/lib/langs";
import { useUiPrefs } from "@/lib/ui-prefs";
import { VOICES_COPY } from "@/lib/voice/voices";
import { useSettingsAccount } from "@/components/settings/account";
import { AiTab } from "@/components/settings/AiTab";
import { LanguageTab, ProfileTab } from "@/components/settings/ProfileTab";
import { SecurityTab } from "@/components/settings/SecurityTab";
import { SETTINGS_COPY } from "@/components/settings/settings-copy";
import { UsageTab, type ExportProject } from "@/components/settings/UsageTab";
import { AppearanceTab } from "@/components/settings/AppearanceTab";
import { ExperienceTab } from "@/components/settings/ExperienceTab";
import { PrivacyCards } from "@/components/settings/PrivacyCards";
import { PushCard } from "@/components/settings/PushCard";
import { VoiceCard } from "@/components/settings/VoiceCard";
import { groupsCopy, type SettingsHeading, type SettingsSection } from "@/components/settings/groups-copy";

export type SettingsTab = SettingsSection;

/** Every section under its heading; the words come from groups-copy. */
const LIST: { heading: SettingsHeading; items: { id: SettingsTab; Icon: LucideIcon; tone: string }[] }[] = [
  {
    heading: "account",
    items: [
      { id: "profile", Icon: UserRound, tone: "#8b5cf6" },
      { id: "language", Icon: Globe, tone: "#0284c7" },
      { id: "security", Icon: ShieldCheck, tone: "#059669" },
      { id: "plan", Icon: Crown, tone: "#d97706" },
      { id: "notifications", Icon: Bell, tone: "#e11d48" },
    ],
  },
  {
    heading: "display",
    items: [
      { id: "appearance", Icon: Palette, tone: "#db2777" },
      { id: "accessibility", Icon: Accessibility, tone: "#2563eb" },
      { id: "start", Icon: House, tone: "#0d9488" },
    ],
  },
  {
    heading: "sound",
    items: [
      { id: "voice", Icon: AudioLines, tone: "#9333ea" },
      { id: "sounds", Icon: Volume2, tone: "#ea580c" },
    ],
  },
  {
    heading: "create",
    items: [
      { id: "building", Icon: Wand2, tone: "#7c3aed" },
      { id: "personal", Icon: Brain, tone: "#c026d3" },
    ],
  },
  {
    heading: "more",
    items: [
      { id: "privacy", Icon: LockKeyhole, tone: "#475569" },
      { id: "help", Icon: Info, tone: "#0891b2" },
    ],
  },
];
const ITEMS = LIST.flatMap((g) => g.items);

/** Sections that say something different when signed out, so they wait to know who is signed in. */
const ACCOUNT_TABS = new Set<SettingsTab>(["profile", "security", "plan", "notifications", "voice", "start", "personal"]);

export function SettingsDialog({
  open,
  onOpenChange,
  project,
  initialTab,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: ExportProject;
  /** Opens straight on one section; without it, on the list. */
  initialTab?: SettingsTab;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <SettingsContent initialTab={initialTab ?? null} {...(project ? { project } : {})} />}
    </Dialog>
  );
}

function SettingsContent({ project, initialTab }: { project?: ExportProject; initialTab: SettingsTab | null }) {
  const { lang, dir } = useI18n();
  const c = SETTINGS_COPY[lang] ?? SETTINGS_COPY.en;
  const g = groupsCopy(lang);
  const { voice } = useUiPrefs();
  const [tab, setTab] = useState<SettingsTab | null>(initialTab);
  const account = useSettingsAccount();
  const data = account.data ?? null;
  const panelRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  /** Where the list was, and which row was pressed, for coming back to the same place. */
  const left = useRef<{ id: SettingsTab; top: number } | null>(null);
  const moved = useRef(false);

  function go(next: SettingsTab | null) {
    if (next) left.current = { id: next, top: panelRef.current?.scrollTop ?? 0 };
    moved.current = true;
    setTab(next);
  }

  useLayoutEffect(() => {
    if (!moved.current) return;
    const panel = panelRef.current;
    if (tab) {
      panel?.scrollTo({ top: 0 });
      backRef.current?.focus({ preventScroll: true });
    } else {
      panel?.scrollTo({ top: left.current?.top ?? 0 });
      if (left.current) document.getElementById(`settings-row-${left.current.id}`)?.focus({ preventScroll: true });
    }
  }, [tab]);

  useScrollFades(panelRef, "y", [tab]);

  const Back = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Forward = dir === "rtl" ? ChevronLeft : ChevronRight;
  const active = ITEMS.find((x) => x.id === tab);
  /** Under a row's name: the current choice where there is one, else what is inside. */
  const sub = (id: SettingsTab) =>
    id === "language" ? langMeta(lang).label : id === "voice" ? `${VOICES_COPY[lang].names[voice]} · ${VOICES_COPY[lang].about[voice]}` : g.sections[id].sub;

  const tile = (x: (typeof ITEMS)[number]) => (
    <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl shadow-sm" style={{ background: x.tone, color: "#fff" }}>
      <x.Icon className="h-[18px] w-[18px]" />
    </span>
  );

  return (
    <DialogContent
      dir={dir}
      lang={lang}
      className="flex h-[min(92dvh,780px)] w-[calc(100%-1rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-3xl border border-foreground/10 bg-[#0e0919]/90 p-0 text-foreground shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_50px_-20px_rgba(168,85,247,0.45)] backdrop-blur-2xl sm:rounded-3xl"
    >
      <header className="flex min-h-16 shrink-0 items-center gap-3 border-b border-foreground/10 bg-foreground/[0.02] py-3 pe-14 ps-4 sm:ps-6">
        {active ? (
          <>
            <button
              ref={backRef}
              type="button"
              onClick={() => go(null)}
              aria-label={`${g.back}: ${c.title}`}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-foreground/15 bg-foreground/[0.06] text-foreground transition hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Back className="h-5 w-5" aria-hidden />
            </button>
            {tile(active)}
          </>
        ) : (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-primary/40 bg-primary/20 shadow-[0_0_18px_-6px_var(--primary)]">
            <Settings className="h-4 w-4 text-primary" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <DialogTitle className="truncate font-display text-lg font-bold leading-tight tracking-tight text-foreground">
            {active ? g.sections[active.id].title : c.title}
          </DialogTitle>
          <DialogDescription className={active ? "truncate text-xs text-foreground/60" : "sr-only"}>
            {active ? sub(active.id) : LIST.map((x) => g.headings[x.heading]).join(" · ")}
          </DialogDescription>
        </div>
      </header>

      <div ref={panelRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-4 sm:px-6 sm:pt-5">
        {!tab ? (
          <nav key="list" aria-label={c.title} className="cravio-settings-page space-y-5">
            {LIST.map((group) => (
              <section key={group.heading} aria-labelledby={`settings-h-${group.heading}`}>
                <h3 id={`settings-h-${group.heading}`} className="mb-2 px-1 text-xs font-semibold text-foreground/60">
                  {g.headings[group.heading]}
                </h3>
                <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/[0.04]">
                  {group.items.map((x) => (
                    <li key={x.id}>
                      <button
                        id={`settings-row-${x.id}`}
                        type="button"
                        onClick={() => go(x.id)}
                        className="flex min-h-16 w-full items-center gap-3 px-3.5 py-2.5 text-start transition hover:bg-foreground/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        {tile(x)}
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-foreground">{g.sections[x.id].title}</span>
                          <span className="block text-xs leading-snug text-foreground/60">{sub(x.id)}</span>
                        </span>
                        <Forward className="h-4 w-4 shrink-0 text-foreground/40" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
        ) : (
          <div key={tab} className="cravio-settings-page">
            {account.isPending && ACCOUNT_TABS.has(tab) ? (
              <div className="space-y-4" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-28 animate-pulse rounded-2xl border border-foreground/10 bg-foreground/[0.04]" />
                ))}
              </div>
            ) : tab === "profile" ? (
              <ProfileTab c={c} account={data} />
            ) : tab === "language" ? (
              <LanguageTab c={c} />
            ) : tab === "security" ? (
              <SecurityTab c={c} account={data} />
            ) : tab === "plan" ? (
              <div className="space-y-4">
                <UsageTab c={c} account={data} part="plan" {...(project ? { project } : {})} />
                {data && <InviteButton className="w-full" />}
              </div>
            ) : tab === "notifications" ? (
              <div className="space-y-4">
                <UsageTab c={c} account={data} part="alerts" />
                {data && <PushCard lang={lang} />}
              </div>
            ) : tab === "appearance" || tab === "accessibility" ? (
              <AppearanceTab c={c} account={data} part={tab} />
            ) : tab === "start" || tab === "sounds" ? (
              <ExperienceTab c={c} account={data} part={tab} />
            ) : tab === "voice" ? (
              <VoiceCard signedIn={!!data} />
            ) : tab === "building" || tab === "personal" ? (
              <AiTab c={c} account={data} part={tab} />
            ) : (
              <div className="space-y-4">
                <PrivacyCards part={tab} />
              </div>
            )}
          </div>
        )}
      </div>
    </DialogContent>
  );
}
