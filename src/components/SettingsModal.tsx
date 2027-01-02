import { InviteButton } from "@/components/referral/InviteHost";
import { useScrollFades } from "@/hooks/useScrollFades";
import { useRef, useState, type KeyboardEvent } from "react";
import { BarChart3, Brain, Palette, Settings, ShieldCheck, UserRound, Volume2, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { useSettingsAccount } from "@/components/settings/account";
import { AiTab } from "@/components/settings/AiTab";
import { ProfileTab } from "@/components/settings/ProfileTab";
import { SecurityTab } from "@/components/settings/SecurityTab";
import { SETTINGS_COPY } from "@/components/settings/settings-copy";
import { UsageTab, type ExportProject } from "@/components/settings/UsageTab";
import { AppearanceTab } from "@/components/settings/AppearanceTab";
import { ExperienceTab } from "@/components/settings/ExperienceTab";
import { PrivacyCards } from "@/components/settings/PrivacyCards";
import { PushCard } from "@/components/settings/PushCard";
import { groupsCopy, type SettingsGroup } from "@/components/settings/groups-copy";

export type SettingsTab = SettingsGroup;
/** Six groups, each with an icon; the words (title + subtitle) come from groups-copy. */
const TABS: { id: SettingsTab; Icon: LucideIcon }[] = [
  { id: "profile", Icon: UserRound },
  { id: "appearance", Icon: Palette },
  { id: "experience", Icon: Volume2 },
  { id: "ai", Icon: Brain },
  { id: "security", Icon: ShieldCheck },
  { id: "usage", Icon: BarChart3 },
];
/** Groups that say something different when signed out, so they wait to know who is signed in. */
const ACCOUNT_TABS = new Set<SettingsTab>(["profile", "experience", "ai", "security", "usage"]);

export function SettingsDialog({
  open,
  onOpenChange,
  project,
  initialTab = "profile",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: ExportProject;
  initialTab?: SettingsTab;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <SettingsContent initialTab={initialTab} {...(project ? { project } : {})} />}
    </Dialog>
  );
}

function SettingsContent({
  project,
  initialTab,
}: {
  project?: ExportProject;
  initialTab: SettingsTab;
}) {
  const { lang, dir } = useI18n();
  const c = SETTINGS_COPY[lang] ?? SETTINGS_COPY.en;
  const g = groupsCopy(lang);
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const account = useSettingsAccount();
  const tabRefs = useRef<Partial<Record<SettingsTab, HTMLButtonElement | null>>>({});
  const panelRef = useRef<HTMLDivElement>(null);

  function select(next: SettingsTab, focus = false) {
    setTab(next);
    panelRef.current?.scrollTo({ top: 0 });
    if (focus) tabRefs.current[next]?.focus();
  }

  // Arrow keys move between tabs; the "forward" arrow follows the reading direction.
  function onTabKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = TABS.findIndex((x) => x.id === tab);
    const forward = dir === "rtl" ? ["ArrowLeft", "ArrowDown"] : ["ArrowRight", "ArrowDown"];
    const back = dir === "rtl" ? ["ArrowRight", "ArrowUp"] : ["ArrowLeft", "ArrowUp"];
    let next = -1;
    if (forward.includes(e.key)) next = (i + 1) % TABS.length;
    else if (back.includes(e.key)) next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    select(TABS[next]!.id, true);
  }

  const data = account.data ?? null;
  const active = TABS.find((x) => x.id === tab)!;
  useScrollFades(panelRef, "y", [tab]);

  return (
    <DialogContent
      dir={dir}
      lang={lang}
      className="flex h-[min(92dvh,780px)] w-[calc(100%-1rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-3xl border border-foreground/10 bg-[#0e0919]/90 p-0 text-foreground shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_50px_-20px_rgba(168,85,247,0.45)] backdrop-blur-2xl sm:flex-row sm:rounded-3xl"
    >
      <aside className="shrink-0 border-b border-foreground/10 bg-foreground/[0.02] px-4 pb-3 pt-4 sm:w-64 sm:border-b-0 sm:border-e sm:px-4 sm:py-6">
        <DialogTitle className="flex items-center gap-2 pe-10 font-display text-xl font-bold tracking-tight text-foreground sm:px-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl border border-primary/40 bg-primary/20 shadow-[0_0_18px_-6px_var(--primary)]">
            <Settings className="h-4 w-4 text-purple-200" />
          </span>
          {c.title}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {TABS.map((x) => g.groups[x.id].title).join(" · ")}
        </DialogDescription>
        <div
          role="tablist"
          aria-label={c.title}
          aria-orientation="vertical"
          onKeyDown={onTabKey}
          // On a phone all six show at once, two rows of three.
          className="mt-3 grid grid-cols-3 gap-1.5 sm:mt-6 sm:flex sm:flex-col sm:gap-1"
        >
          {TABS.map((x) => {
            const on = x.id === tab;
            return (
              <button
                key={x.id}
                ref={(el) => {
                  tabRefs.current[x.id] = el;
                }}
                id={`settings-tab-${x.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="settings-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => select(x.id)}
                className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-1.5 text-center text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-full sm:shrink-0 sm:flex-row sm:justify-start sm:gap-2.5 sm:rounded-xl sm:px-3 sm:text-sm sm:py-2.5 sm:text-start ${
                  on
                    ? "border-primary/50 bg-primary/20 text-white shadow-[0_0_24px_-10px_var(--primary)]"
                    : "border-foreground/10 bg-foreground/[0.03] text-foreground/65 hover:border-foreground/20 hover:bg-foreground/[0.07] hover:text-foreground sm:border-transparent sm:bg-transparent"
                }`}
              >
                <x.Icon aria-hidden className={`h-4 w-4 shrink-0 ${on ? "text-primary" : "opacity-70"}`} />
                <span className="min-w-0 max-w-full">
                  <span className="line-clamp-2 break-words font-medium leading-tight sm:hidden">{g.groups[x.id].short}</span>
                  <span className="hidden font-medium sm:block">{g.groups[x.id].title}</span>
                  <span className="hidden text-[11px] leading-snug text-foreground/50 sm:block">{g.groups[x.id].sub}</span>
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <div
        ref={panelRef}
        id="settings-panel"
        role="tabpanel"
        aria-labelledby={`settings-tab-${tab}`}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4 sm:px-7 sm:pt-6"
      >
        <header className="mb-5 pe-10">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <active.Icon aria-hidden className="h-5 w-5 text-primary" />
            {g.groups[tab].title}
          </h2>
          <p className="mt-0.5 text-xs text-foreground/55">{g.groups[tab].sub}</p>
        </header>
        {account.isPending && ACCOUNT_TABS.has(tab) ? (
          <div className="space-y-4" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-foreground/10 bg-foreground/[0.04]"
              />
            ))}
          </div>
        ) : tab === "profile" ? (
          <ProfileTab c={c} account={data} />
        ) : tab === "appearance" ? (
          <AppearanceTab c={c} account={data} />
        ) : tab === "experience" ? (
          <ExperienceTab c={c} account={data} />
        ) : tab === "ai" ? (
          <AiTab c={c} account={data} />
        ) : tab === "security" ? (
          <SecurityTab c={c} account={data} />
        ) : (
          <div className="space-y-4">
            {data && <InviteButton className="w-full" />}
            <UsageTab c={c} account={data} {...(project ? { project } : {})} />
            {data && <PushCard lang={lang} />}
            <PrivacyCards />
          </div>
        )}
      </div>
    </DialogContent>
  );
}
