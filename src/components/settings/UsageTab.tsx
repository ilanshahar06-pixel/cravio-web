import { useState, type ReactNode } from "react";
import { billingErrorCode, billingErrorText, billingKind, paymentCopy } from "@/lib/payments/stripe";
import { getBillingSummary, openBillingPortal } from "@/lib/payments/payments.functions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bell,
  Coins,
  Crown,
  Download,
  Hammer,
  LoaderCircle,
  CreditCard,
  LockKeyhole,
  Wrench,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { creditPlansCopy } from "@/lib/credit-plans";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { ACCOUNT_PREFS_KEY, saveAccountPrefs, useAccountPrefs } from "@/lib/account-prefs";
import { choosePlan, getMyCredits, getMyFixes, setOverageChoice } from "@/lib/credits.functions";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_ACCOUNT_PREFS, type AccountPrefs } from "@/lib/prefs-core";
import { downloadProjectZip } from "@/lib/project-export";
import { exportProjectZip } from "@/lib/project-export.functions";
import type { SettingsAccount } from "./account";
import { fill, type SettingsCopy } from "./settings-copy";
import { Card, SignInPrompt, ToggleRow, ghostButton } from "./ui";
import { groupsCopy } from "./groups-copy";

export type ExportProject = { id: string; name: string; code: string };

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
    <div className="rounded-2xl border border-foreground/10 bg-black/25 p-4">
      <div className="flex items-center gap-2 text-xs text-foreground/60">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
        {unlimited ? (
          <span className="text-lg">{unlimitedLabel}</span>
        ) : (
          <span dir="ltr">
            {value}
            <span className="text-sm font-medium text-foreground/40"> / {max}</span>
          </span>
        )}
      </p>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/10"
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
  part,
}: {
  c: SettingsCopy;
  account: SettingsAccount | null;
  part: "plan" | "alerts";
  project?: ExportProject;
}) {
  const { locale, lang } = useI18n();
  const cp = creditPlansCopy(lang);
  const qc = useQueryClient();
  const creditsFn = useServerFn(getMyCredits);
  const fixesFn = useServerFn(getMyFixes);
  const prefs = useAccountPrefs();
  const chooseFn = useServerFn(choosePlan);
  const overageFn = useServerFn(setOverageChoice);
  const [planBusy, setPlanBusy] = useState(false);
  const pc = paymentCopy(lang);
  const billingFn = useServerFn(getBillingSummary);
  const portalFn = useServerFn(openBillingPortal);
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);
  const billing = useQuery({
    queryKey: ["billing-summary"],
    queryFn: () => billingFn(),
    enabled: !!account,
    staleTime: 30_000,
    retry: false,
  });

  async function openPortal() {
    if (portalBusy) return;
    setPortalBusy(true);
    setPortalError(null);
    const r = await portalFn().catch(() => ({ failed: true as const }));
    if ("url" in r && r.url) {
      window.location.assign(r.url);
      return; // stays busy while the page changes
    }
    setPortalError("noCustomer" in r ? pc.noCustomer : "notConfigured" in r ? pc.notConfigured : pc.portalFailed);
    setPortalBusy(false);
  }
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
  const cd = credits.data;
  const planName = cd && cd.plan !== "free" ? cp.names[cd.plan] : cp.freeName;

  async function planAction(work: () => Promise<unknown>, done: string) {
    if (planBusy) return;
    setPlanBusy(true);
    try {
      await work();
      toast.success(done);
      void qc.invalidateQueries({ queryKey: ["my-credits"] });
      void qc.invalidateQueries({ queryKey: ["fixes"] });
    } catch (e) {
      toast.error(billingErrorText(billingErrorCode(e instanceof Error ? e.message : ""), pc));
    } finally {
      setPlanBusy(false);
    }
  }

  async function setAlert(key: keyof AccountPrefs, on: boolean) {
    qc.setQueryData(ACCOUNT_PREFS_KEY, { ...DEFAULT_ACCOUNT_PREFS, ...prefs.data, [key]: on });
    try {
      await saveAccountPrefs({ [key]: on });
    } catch {
      toast.error(c.error);
    }
    void qc.invalidateQueries({ queryKey: ACCOUNT_PREFS_KEY });
  }

  if (!account) return <SignInPrompt text={groupsCopy(lang).signInAccount} cta={groupsCopy(lang).signInCta} />;

  const resetTime = cd?.resetsAt
    ? cd.month
      ? new Date(cd.month.resetsAt).toLocaleDateString(locale, { day: "numeric", month: "short" })
      : new Date(cd.resetsAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })
    : "";

  if (part === "alerts")
    return (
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
      </Card>
    );

  return (
    <div className="space-y-4">
      <Card
        title={c.usage}
        icon={<Coins className="h-4 w-4 text-accent" />}
        {...(resetTime && (!isPro || cd?.month) ? { hint: fill(c.resets, { time: resetTime }) } : {})}
      >
        {credits.isPending ? (
          <LoaderCircle className="h-5 w-5 animate-spin text-foreground/50" />
        ) : credits.isError ? (
          <button type="button" className={ghostButton} onClick={() => void credits.refetch()}>
            {c.error}
          </button>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {cd?.month ? (
              <Meter
                icon={<Zap className="h-3.5 w-3.5 text-yellow-300" />}
                label={cp.meterMonth}
                value={Math.max(0, cd.month.limit - cd.month.used)}
                max={cd.month.limit}
                unlimitedLabel={c.unlimited}
                accent="#a855f7"
              />
            ) : (
              <Meter
                icon={<Zap className="h-3.5 w-3.5 text-yellow-300" />}
                label={isPro ? c.credits : cp.meterDay}
                value={Math.max(0, (cd?.day.limit ?? 0) - (cd?.day.used ?? 0))}
                max={cd?.day.limit ?? 0}
                unlimited={isPro}
                unlimitedLabel={c.unlimited}
                accent="#a855f7"
              />
            )}
            {cd?.week && (
              <Meter
                icon={<Hammer className="h-3.5 w-3.5 text-cyan-300" />}
                label={cp.meterWeek}
                value={Math.max(0, cd.week.limit - cd.week.used)}
                max={cd.week.limit}
                unlimitedLabel={c.unlimited}
                accent="#22d3ee"
              />
            )}
            <Meter
              icon={<Wrench className="h-3.5 w-3.5 text-emerald-300" />}
              label={c.fixes}
              value={fixes.data?.remaining ?? 0}
              max={fixes.data?.limit ?? 0}
              unlimited={fixes.data?.unlimited === true}
              unlimitedLabel={c.unlimited}
              accent="#34d399"
            />
            {cd && cd.overageUsed > 0 && (
              <p className="text-xs text-fuchsia-200/80 sm:col-span-3">
                {fill(cp.paygUsed, { n: String(cd.overageUsed) })}
              </p>
            )}
          </div>
        )}
      </Card>

      {project && <ExportCard c={c} project={project} isPro={isPro} />}

      <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/25 via-fuchsia-500/10 to-cyan-400/10 p-5 shadow-[0_0_40px_-12px_var(--primary)]">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-10 -top-10 h-36 w-36 rounded-full bg-primary/40 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
              <Crown className="h-5 w-5 text-yellow-300" />
              {isPro ? fill(cp.planOn, { plan: planName }) : c.proTitle}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-foreground/75">
              {isPro ? cp.planPerks : fill(cp.freePerks, { n: String(cd?.day.limit ?? 0) })}
            </p>
            <p className="mt-2">
              <span className="inline-flex items-center rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-0.5 text-xs font-semibold text-foreground/85">
                {(() => {
                  const kind = billingKind(cd?.plan ?? billing.data?.plan, billing.data?.interval);
                  return kind === "yearly" ? pc.planYearly : kind === "monthly" ? pc.planMonthly : pc.planFree;
                })()}
              </span>
            </p>
            {isPro && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {cd?.overage === "payg" && (
                  <button
                    type="button"
                    disabled={planBusy}
                    onClick={() => void planAction(() => overageFn({ data: { choice: null } }), cp.paygOffDone)}
                    className="text-foreground/60 underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                  >
                    {cp.paygOff}
                  </button>
                )}
                {/* A paid subscription is cancelled in Stripe's portal, not switched off here. */}
                {!billing.data?.hasSubscription && (
                  <button
                    type="button"
                    disabled={planBusy}
                    onClick={() => void planAction(() => chooseFn({ data: { plan: "free" } }), cp.toFreeDone)}
                    className="text-foreground/60 underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                  >
                    {cp.toFree}
                  </button>
                )}
              </div>
            )}
            {billing.data?.canManage && (
              <div className="mt-3 space-y-1.5">
                <button
                  type="button"
                  onClick={() => void openPortal()}
                  disabled={portalBusy}
                  aria-busy={portalBusy}
                  className="inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-foreground/[0.06] px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-foreground/[0.1] disabled:opacity-60"
                >
                  {portalBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {portalBusy ? pc.opening : pc.manage}
                </button>
                {portalError && (
                  <p role="alert" className="text-xs text-destructive">
                    {portalError}
                  </p>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => openCreditPlans({ mode: "plans" })}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#1a0b33] shadow-[0_0_24px_-4px_rgba(255,255,255,0.6)] transition hover:scale-[1.03]"
          >
            <Zap className="h-4 w-4 fill-yellow-400 text-yellow-500" />
            {cp.manage}
          </button>
        </div>
      </div>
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
  const exportFn = useServerFn(exportProjectZip);
  const [busy, setBusy] = useState(false);
  async function download() {
    if (!project.code || !isPro || busy) return;
    setBusy(true);
    try {
      const r = await exportFn({ data: { projectId: project.id } });
      downloadProjectZip(r.fileName, r.zipBase64);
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
