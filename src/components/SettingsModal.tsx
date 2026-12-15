import { useRef, useState, type KeyboardEvent } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { useSettingsAccount } from "@/components/settings/account";
import { AiTab } from "@/components/settings/AiTab";
import { ProfileTab } from "@/components/settings/ProfileTab";
import { SecurityTab } from "@/components/settings/SecurityTab";
import { SETTINGS_COPY } from "@/components/settings/settings-copy";
import { UsageTab, type ExportProject } from "@/components/settings/UsageTab";

export type SettingsTab = "profile" | "ai" | "security" | "usage";
const TABS: { id: SettingsTab; emoji: string }[] = [
  { id: "profile", emoji: "👤" },
  { id: "ai", emoji: "🧠" },
  { id: "security", emoji: "🛡️" },
  { id: "usage", emoji: "📊" },
];

/** Gear button for the builder toolbar; opens settings with the creation's export ready. */
export function SettingsButton({ project }: { project?: ExportProject }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={t("הגדרות")}
        title={t("הגדרות")}
      >
        <Settings />
      </Button>
      <SettingsDialog
        open={open}
        onOpenChange={setOpen}
        initialTab={project ? "usage" : "profile"}
        {...(project ? { project } : {})}
      />
    </>
  );
}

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
  const c = SETTINGS_COPY[lang] ?? SETTINGS_COPY.he;
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const account = useSettingsAccount();
  const tabRefs = useRef<Partial<Record<SettingsTab, HTMLButtonElement | null>>>({});
  const panelRef = useRef<HTMLDivElement>(null);

  function select(next: SettingsTab, focus = false) {
    setTab(next);
    panelRef.current?.scrollTo({ top: 0 });
    if (focus) tabRefs.current[next]?.focus();
    tabRefs.current[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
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

  return (
    <DialogContent
      dir={dir}
      lang={lang}
      className="flex h-[min(92dvh,780px)] w-[calc(100%-1rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-3xl border border-white/10 bg-[#0e0919]/90 p-0 text-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_50px_-20px_rgba(168,85,247,0.45)] backdrop-blur-2xl sm:flex-row sm:rounded-3xl"
    >
      <aside className="shrink-0 border-b border-white/10 bg-white/[0.02] px-4 pb-3 pt-4 sm:w-64 sm:border-b-0 sm:border-e sm:px-4 sm:py-6">
        <DialogTitle className="flex items-center gap-2 pr-10 font-display text-xl font-bold tracking-tight text-white sm:px-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl border border-primary/40 bg-primary/20 shadow-[0_0_18px_-6px_var(--primary)]">
            <Settings className="h-4 w-4 text-purple-200" />
          </span>
          {c.title}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {TABS.map((x) => c.tabs[x.id]).join(" · ")}
        </DialogDescription>
        <div
          role="tablist"
          aria-label={c.title}
          aria-orientation="vertical"
          onKeyDown={onTabKey}
          className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:flex-col sm:gap-1 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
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
                className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-full sm:rounded-xl sm:whitespace-normal sm:px-3 sm:py-2.5 sm:text-start ${
                  on
                    ? "border-primary/50 bg-primary/20 text-white shadow-[0_0_24px_-10px_var(--primary)]"
                    : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/20 hover:bg-white/[0.07] hover:text-white sm:border-transparent sm:bg-transparent"
                }`}
              >
                <span aria-hidden className="text-base leading-none">
                  {x.emoji}
                </span>
                <span className="font-medium">{c.tabs[x.id]}</span>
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
        <h2 className="mb-5 hidden items-center gap-2 pr-10 text-lg font-semibold text-white sm:flex">
          <span aria-hidden>{active.emoji}</span>
          {c.tabs[tab]}
        </h2>
        {account.isPending ? (
          <div className="space-y-4" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]"
              />
            ))}
          </div>
        ) : tab === "profile" ? (
          <ProfileTab c={c} account={data} />
        ) : tab === "ai" ? (
          <AiTab c={c} account={data} />
        ) : tab === "security" ? (
          <SecurityTab c={c} account={data} />
        ) : (
          <UsageTab c={c} account={data} {...(project ? { project } : {})} />
        )}
      </div>
    </DialogContent>
  );
}
