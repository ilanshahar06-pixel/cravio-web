import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bell,
  Coins,
  Crown,
  Download,
  Hammer,
  LoaderCircle,
  LockKeyhole,
  Wrench,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { ProDialog } from "@/components/BudgetPanel";
import { ACCOUNT_PREFS_KEY, saveAccountPrefs, useAccountPrefs } from "@/lib/account-prefs";
import { getMyCredits, getMyFixes } from "@/lib/credits.functions";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_ACCOUNT_PREFS, type AccountPrefs } from "@/lib/prefs-core";
import { downloadProjectZip } from "@/lib/project-export";
import { authorizeProjectExport } from "@/lib/projects.functions";
import type { SettingsAccount } from "./account";
import { fill, type SettingsCopy } from "./settings-copy";
import { Card, ToggleRow, ghostButton } from "./ui";

export type ExportProject = { name: string; code: string };

function Meter({
  icon,
  label,
  value,
  max,
  unlimited,
  unlimitedLabel,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  max: number;
  unlimited?: boolean;
  unlimitedLabel: string;
  accent: string;
}) {
  const pct = unlimited ? 100 : max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
      <div className="flex items-center gap-2 text-xs text-white/60">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums text-white">
        {unlimited ? (
          <span className="text-lg">{unlimitedLabel}</span>
        ) : (
          <span dir="ltr">
            {value}
            <span className="text-sm font-medium text-white/40"> / {max}</span>
          </span>
        )}
      </p>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={unlimited ? 100 : max}
        aria-valuenow={unlimited ? 100 : value}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{ width: `${pct}%`, background: accent, boxShadow: `0 0 12px ${accent}` }}
        />
      </div>
    </div>
  );
}

export function UsageTab({
  c,
  account,
  project,
}: {
  c: SettingsCopy;
  account: SettingsAccount | null;
  project?: ExportProject;
}) {
  const { locale } = useI18n();
  const qc = useQueryClient();
  const creditsFn = useServerFn(getMyCredits);
  const fixesFn = useServerFn(getMyFixes);
  const prefs = useAccountPrefs();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const credits = useQuery({
    queryKey: ["my-credits"],
    queryFn: () => creditsFn(),
    enabled: !!account,
    staleTime: 10_000,
  });
  const fixes = useQuery({
    queryKey: ["fixes"],
    queryFn: () => fixesFn(),
    enabled: !!account,
    staleTime: 10_000,
  });
  const isPro = credits.data?.isPro === true;

  async function setAlert(key: keyof AccountPrefs, on: boolean) {
    qc.setQueryData(ACCOUNT_PREFS_KEY, { ...DEFAULT_ACCOUNT_PREFS, ...prefs.data, [key]: on });
    try {
      await saveAccountPrefs({ [key]: on });
    } catch {
      toast.error(c.error);
    }
    void qc.invalidateQueries({ queryKey: ACCOUNT_PREFS_KEY });
  }

  if (!account)
    return (
      <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/60">
        {c.signInFirst}
      </p>
    );

  const resetTime = credits.data?.resetsAt
    ? new Date(credits.data.resetsAt).toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className="space-y-4">
      <Card
        title={c.usage}
        icon={<Coins className="h-4 w-4 text-accent" />}
        {...(resetTime && !isPro ? { hint: fill(c.resets, { time: resetTime }) } : {})}
      >
        {credits.isPending ? (
          <LoaderCircle className="h-5 w-5 animate-spin text-white/50" />
        ) : credits.isError ? (
          <button type="button" className={ghostButton} onClick={() => void credits.refetch()}>
            {c.error}
          </button>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <Meter
              icon={<Zap className="h-3.5 w-3.5 text-yellow-300" />}
              label={c.credits}
              value={credits.data?.remaining ?? 0}
              max={credits.data?.limit ?? 0}
              unlimited={isPro}
              unlimitedLabel={c.unlimited}
              accent="#a855f7"
            />
            <Meter
              icon={<Hammer className="h-3.5 w-3.5 text-cyan-300" />}
              label={c.builds}
              value={credits.data?.used ?? 0}
              max={credits.data?.limit ?? 0}
              unlimited={isPro}
              unlimitedLabel={c.unlimited}
              accent="#22d3ee"
            />
            <Meter
              icon={<Wrench className="h-3.5 w-3.5 text-emerald-300" />}
              label={c.fixes}
              value={fixes.data?.remaining ?? 0}
              max={fixes.data?.limit ?? 0}
              unlimited={fixes.data?.unlimited === true}
              unlimitedLabel={c.unlimited}
              accent="#34d399"
            />
          </div>
        )}
      </Card>

      <Card title={c.alerts} icon={<Bell className="h-4 w-4 text-accent" />}>
        <ToggleRow
          id="set-alert-following"
          label={c.alertFollowing}
          checked={prefs.data?.notifyFollowing !== false}
          disabled={prefs.isPending}
          onChange={(on) => void setAlert("notifyFollowing", on)}
        />
        <ToggleRow
          id="set-alert-builds"
          label={c.alertBuilds}
          checked={prefs.data?.notifyBuilds !== false}
          disabled={prefs.isPending}
          onChange={(on) => void setAlert("notifyBuilds", on)}
        />
        {/* Remix alerts don't exist yet, so the switch is shown as coming soon rather than pretending to work. */}
        <ToggleRow
          id="set-alert-remix"
          label={c.alertRemix}
          badge={c.soon}
          checked={false}
          disabled
          onChange={() => {}}
        />
      </Card>

      {project && <ExportCard c={c} project={project} isPro={isPro} />}

      <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/25 via-fuchsia-500/10 to-cyan-400/10 p-5 shadow-[0_0_40px_-12px_var(--primary)]">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-10 -top-10 h-36 w-36 rounded-full bg-primary/40 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Crown className="h-5 w-5 text-yellow-300" />
              {isPro ? c.proActive : c.proTitle}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-white/75">
              {isPro && credits.data?.proUntil
                ? fill(c.proUntil, {
                    date: new Date(credits.data.proUntil).toLocaleDateString(locale),
                  })
                : c.proBody}
            </p>
          </div>
          {!isPro && (
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#1a0b33] shadow-[0_0_24px_-4px_rgba(255,255,255,0.6)] transition hover:scale-[1.03]"
            >
              <Zap className="h-4 w-4 fill-yellow-400 text-yellow-500" />
              {c.upgrade}
            </button>
          )}
        </div>
      </div>
      {upgradeOpen && (
        <ProDialog
          onClose={() => setUpgradeOpen(false)}
          onUpgraded={() => {
            void qc.invalidateQueries({ queryKey: ["my-credits"] });
          }}
        />
      )}
    </div>
  );
}

function ExportCard({
  c,
  project,
  isPro,
}: {
  c: SettingsCopy;
  project: ExportProject;
  isPro: boolean;
}) {
  const authorizeFn = useServerFn(authorizeProjectExport);
  const [busy, setBusy] = useState(false);
  async function download() {
    if (!project.code || !isPro || busy) return;
    setBusy(true);
    try {
      // The server confirms the Pro plan; the button state alone is not trusted.
      await authorizeFn();
      downloadProjectZip(project.name, project.code, isPro);
      toast.success(c.exportReady);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : c.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card
      title={c.export}
      icon={<Download className="h-4 w-4 text-accent" />}
      {...(!project.code ? { hint: c.noCode } : !isPro ? { hint: c.exportProOnly } : {})}
    >
      <button
        type="button"
        className={ghostButton}
        disabled={!project.code || !isPro || busy}
        onClick={() => void download()}
      >
        {busy ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : isPro ? (
          <Download className="h-4 w-4" />
        ) : (
          <LockKeyhole className="h-4 w-4" />
        )}
        {c.exportZip}
      </button>
    </Card>
  );
}
