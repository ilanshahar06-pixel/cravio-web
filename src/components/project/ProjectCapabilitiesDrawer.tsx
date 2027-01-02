import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bot,
  Cable,
  CreditCard,
  Database,
  Download,
  Gauge,
  HardDrive,
  Loader2,
  Mail,
  Search,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
  Check,
  AlertTriangle,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { HUB_COPY, HUB_TABS, type HubTab } from "@/lib/capabilities-copy";
import {
  codeStats,
  detectAuth,
  detectEmails,
  detectPayments,
  detectStorage,
  formatBytes,
  readSeo,
  securityScan,
  storageKeys,
} from "@/lib/capabilities";
import { AUDIT_AREAS, areaScores, auditCreation, auditFixPrompt, instantFix } from "@/lib/simulator/audit";
import { auditCopy } from "@/lib/simulator/audit-copy";
import { fireworks } from "@/lib/fireworks";
import { playSystemSound } from "@/lib/sound";
import { fill } from "@/lib/teaser";
import type { SimReport } from "@/lib/simulator/hook";
import { getMyCredits } from "@/lib/credits.functions";
import { deleteProject, updateProject } from "@/lib/projects.functions";
import { exportProjectZip } from "@/lib/project-export.functions";
import { downloadProjectZip } from "@/lib/project-export";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { getCreatorProfile } from "@/lib/creators.functions";
import { SettingsDialog } from "@/components/SettingsModal";
import { cravioConfirm } from "@/components/ConfirmHost";

export type HubProject = {
  id: string;
  owner_id: string;
  name: string;
  code: string;
  is_published: boolean;
  publish_slug: string | null;
  updated_at?: string;
  versions?: unknown;
  prompts_history?: unknown;
};

const ICONS: Record<HubTab, typeof BarChart3> = {
  analytics: BarChart3,
  database: Database,
  users: Users,
  storage: HardDrive,
  ai: Bot,
  payments: CreditCard,
  emails: Mail,
  connectors: Cable,
  security: ShieldCheck,
  seo: Search,
  usage: Wallet,
  settings: Settings2,
};

export function ProjectCapabilitiesDrawer({
  project,
  sim,
  simRunning,
  onClose,
  onRunAudit,
  onFix,
  onInstantFix,
  onAsk,
  onNativeExport,
  onPublish,
}: {
  project: HubProject;
  sim: SimReport | null;
  simRunning: boolean;
  onClose: () => void;
  onRunAudit: () => void;
  onFix: (prompt: string) => void;
  /** Saves code repaired on the device by the free instant fixer. */
  onInstantFix?: (code: string) => Promise<boolean>;
  onAsk: (prompt: string) => void;
  onNativeExport: () => void;
  onPublish: () => void;
}) {
  const { lang, dir, locale } = useI18n();
  const c = HUB_COPY[lang];
  const [tab, setTab] = useState<HubTab | "audit">("audit");
  const audit = useMemo(() => auditCreation(project.code, sim), [project.code, sim]);

  const nav = (id: HubTab | "audit", label: string, Icon: typeof BarChart3) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      aria-current={tab === id}
      className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-start text-sm transition md:w-full ${tab === id ? "on-accent bg-purple-600 text-white shadow-[0_0_14px_-4px_rgba(168,85,247,.9)]" : "text-white/65 hover:bg-white/5 hover:text-white"}`}
    >
      <Icon size={16} className="shrink-0" /> <span className="truncate">{label}</span>
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-[75] flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-label={c.title}
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col border-s border-purple-500/30 bg-[#0d0818]/95 text-white shadow-[0_0_60px_-10px_rgba(168,85,247,.6)] animate-in slide-in-from-right-10 rtl:slide-in-from-left-10 duration-300"
      >
        <header className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <h2 className="flex items-center gap-2 font-display text-lg">
            <Sparkles size={18} className="text-cyan-300" /> {c.title}
          </h2>
          <button
            onClick={onClose}
            aria-label="close"
            className="rounded-full p-1.5 text-white/60 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 p-2 md:w-52 md:flex-col md:overflow-y-auto md:border-b-0 md:border-e">
            {nav("audit", c.audit, Gauge)}
            {HUB_TABS.map((id) => nav(id, c.tabs[id], ICONS[id]))}
          </nav>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {tab === "audit" && (
              <AuditPanel
                audit={audit}
                sim={sim}
                running={simRunning}
                onRun={onRunAudit}
                code={project.code}
                onFix={onFix}
                onInstantFix={onInstantFix}
              />
            )}
            {tab === "analytics" && <AnalyticsPanel project={project} locale={locale} />}
            {tab === "database" && <DatabasePanel code={project.code} onAsk={onAsk} />}
            {tab === "users" && (
              <Simple
                found={detectAuth(project.code)}
                foundText={c.usersFound}
                noneText={c.usersNone}
                ask={c.usersAsk}
                onAsk={onAsk}
              />
            )}
            {tab === "storage" && <StoragePanel code={project.code} />}
            {tab === "ai" && <AiPanel />}
            {tab === "payments" && (
              <Simple
                found={detectPayments(project.code)}
                foundText={c.payFound}
                noneText={c.payNone}
                note={c.paySoon}
              />
            )}
            {tab === "emails" && (
              <Simple
                found={detectEmails(project.code)}
                foundText={c.mailFound}
                noneText={c.mailNone}
                ask={c.mailAsk}
                onAsk={onAsk}
              />
            )}
            {tab === "connectors" && <ConnectorsPanel />}
            {tab === "security" && <SecurityPanel code={project.code} onFix={onFix} />}
            {tab === "seo" && <SeoPanel code={project.code} onFix={onFix} />}
            {tab === "usage" && <UsagePanel />}
            {tab === "settings" && (
              <SettingsPanel
                project={project}
                onClose={onClose}
                onNativeExport={onNativeExport}
                onPublish={onPublish}
              />
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">{children}</section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/5 py-2 text-sm last:border-0">
      <span className="text-white/55">{label}</span>
      <span className="min-w-0 truncate text-end font-medium">{value}</span>
    </div>
  );
}

function AskButton({ prompt, onAsk }: { prompt: string; onAsk: (p: string) => void }) {
  const { lang } = useI18n();
  return (
    <button
      onClick={() => onAsk(prompt)}
      className="mt-3 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-3 py-2 text-sm font-semibold hover:bg-purple-500"
    >
      <Sparkles size={15} /> {HUB_COPY[lang].ask}
    </button>
  );
}

/** A score's number: readable on light and dark (deeper tones in light mode). */
function scoreTextClass(s: number) {
  return s >= 90 ? "text-emerald-700 dark:text-emerald-400" : s >= 70 ? "text-amber-700 dark:text-yellow-400" : "text-red-700 dark:text-red-400";
}

function scoreColor(s: number) {
  return s >= 90 ? "#34d399" : s >= 70 ? "#facc15" : "#f87171";
}

function AuditPanel({
  audit,
  sim,
  running,
  onRun,
  code,
  onFix: sendAiFix,
  onInstantFix,
}: {
  audit: ReturnType<typeof auditCreation>;
  sim: SimReport | null;
  running: boolean;
  onRun: () => void;
  code: string;
  onFix: (prompt: string) => void;
  onInstantFix?: (code: string) => Promise<boolean>;
}) {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const ac = auditCopy(lang);
  const areas = areaScores(audit);
  const [fixing, setFixing] = useState(false);
  // Reaching 100 (after any fix) is celebrated once.
  const prevScore = useRef(audit.score);
  useEffect(() => {
    if (prevScore.current < 100 && audit.score >= 100) {
      playSystemSound("success");
      fireworks();
    }
    prevScore.current = audit.score;
  }, [audit.score]);
  /** Fix to 100: first the free instant fixer on the device, then (free) AI for what is left. */
  const onFix = async () => {
    setFixing(true);
    try {
      let next = audit;
      const r = instantFix(code, lang);
      if (r.fixed.length && onInstantFix && (await onInstantFix(r.code))) {
        toast.success(fill(ac.instant, { n: r.fixed.length }));
        next = auditCreation(r.code, sim);
      }
      if (next.score >= 100) {
        toast.success(ac.reached, { className: "launch-toast", duration: 6000 });
        return;
      }
      toast(ac.aiRest);
      sendAiFix(auditFixPrompt(next));
    } finally {
      setFixing(false);
    }
  };
  const r = 52;
  const circ = 2 * Math.PI * r;
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center gap-5">
          <svg
            width="130"
            height="130"
            viewBox="0 0 130 130"
            role="img"
            aria-label={`${audit.score}/100`}
          >
            <circle
              cx="65"
              cy="65"
              r={r}
              stroke="rgba(255,255,255,.08)"
              strokeWidth="12"
              fill="none"
            />
            <circle
              cx="65"
              cy="65"
              r={r}
              stroke={scoreColor(audit.score)}
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - audit.score / 100)}
              transform="rotate(-90 65 65)"
              style={{
                transition: "stroke-dashoffset .8s ease",
                filter: `drop-shadow(0 0 8px ${scoreColor(audit.score)})`,
              }}
            />
            <text x="65" y="72" textAnchor="middle" fill="currentColor" className="fill-foreground" fontSize="30" fontWeight="800">
              {audit.score}
            </text>
          </svg>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg">{c.audit}</h3>
            <p className="mt-1 text-xs text-white/55">{c.playtestHint}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={onRun}
                disabled={running}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20 disabled:opacity-60"
              >
                {running ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}{" "}
                {running ? c.running : c.runAudit}
              </button>
              {audit.score < 100 ? (
                <button
                  onClick={() => void onFix()}
                  disabled={fixing}
                  title={ac.free}
                  className="upgrade-glow inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-3 py-2 text-sm font-bold shadow-[0_0_22px_rgba(168,85,247,.6)] disabled:opacity-60"
                >
                  {fixing ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} {fixing ? ac.fixing : ac.fix}
                </button>
              ) : (
                <span className="self-center text-sm font-bold text-emerald-700 dark:text-emerald-300">{c.perfect}</span>
              )}
            </div>
          </div>
        </div>
      </Card>
      <div className="grid gap-2 sm:grid-cols-2">
        {AUDIT_AREAS.map((a) => (
          <div key={a} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">{ac.areas[a]}</span>
              <span className={`font-display text-xl font-bold tabular-nums dark:[text-shadow:0_0_12px_currentColor] ${scoreTextClass(areas[a])}`}>{areas[a]}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={ac.areas[a]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={areas[a]}>
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${areas[a]}%`, background: scoreColor(areas[a]), boxShadow: `0 0 10px ${scoreColor(areas[a])}` }} />
            </div>
            <p className="mt-1.5 text-[11px] text-white/45">{ac.hints[a]}</p>
          </div>
        ))}
      </div>
      <Card>
        <ul className="grid gap-1 sm:grid-cols-2">
          {audit.checks.map((ch) => (
            <li key={ch.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm">
              {ch.ok ? (
                <Check size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle size={15} className="shrink-0 text-amber-400" />
              )}
              <span className={ch.ok ? "text-white/80" : "text-white"}>{c.checks[ch.id]}</span>
              {ch.detail && ch.id !== "errors" && (
                <span dir="ltr" className="ms-auto text-[11px] text-white/40">
                  {ch.detail}
                </span>
              )}
            </li>
          ))}
        </ul>
        {!sim && <p className="mt-2 text-xs text-white/45">{c.noPlaytest}</p>}
      </Card>
      {sim && sim.errors.length > 0 && (
        <Card>
          <h4 className="mb-2 text-sm font-semibold text-rose-300">🐞 {c.errorsFound}</h4>
          <ul className="space-y-1">
            {sim.errors.map((e) => (
              <li
                key={e}
                dir="ltr"
                className="rounded-lg bg-rose-500/10 px-2 py-1 font-mono text-[11px] text-rose-200"
              >
                {e}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function AnalyticsPanel({ project, locale }: { project: HubProject; locale: string }) {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const profileFn = useServerFn(getCreatorProfile);
  const profile = useQuery({
    queryKey: ["creator-profile", project.owner_id, 0],
    queryFn: () => profileFn({ data: { creatorId: project.owner_id, page: 0 } }),
    retry: false,
  });
  const versions = Array.isArray(project.versions) ? project.versions.length : 0;
  const prompts = Array.isArray(project.prompts_history) ? project.prompts_history.length : 0;
  const views = profile.data?.profile.total_views;
  return (
    <div className="space-y-4">
      <Card>
        <Row
          label={c.published}
          value={
            project.is_published ? (
              <span className="text-emerald-700 dark:text-emerald-300">✓ /p/{project.publish_slug}</span>
            ) : (
              c.notPublished
            )
          }
        />
        <Row label={c.versions} value={versions.toLocaleString(locale)} />
        <Row label={c.prompts} value={prompts.toLocaleString(locale)} />
        {project.updated_at && (
          <Row label={c.updated} value={new Date(project.updated_at).toLocaleString(locale)} />
        )}
        <Row label={c.creatorViews} value={views == null ? "—" : views.toLocaleString(locale)} />
      </Card>
      <p className="text-xs text-white/45">{c.analyticsNote}</p>
    </div>
  );
}

function DatabasePanel({ code, onAsk }: { code: string; onAsk: (p: string) => void }) {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const s = detectStorage(code);
  const keys = storageKeys(code);
  const uses = s.localStorage || s.indexedDB || s.sessionStorage || s.cookies;
  return (
    <Card>
      <p className="flex items-center gap-2 font-semibold">
        {uses ? (
          <Check size={16} className="text-emerald-600 dark:text-emerald-400" />
        ) : (
          <Database size={16} className="text-white/40" />
        )}
        {uses ? c.dbDevice : c.dbNone}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
        {(["localStorage", "sessionStorage", "indexedDB", "cookies"] as const)
          .filter((k) => s[k])
          .map((k) => (
            <span
              key={k}
              dir="ltr"
              className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-cyan-200"
            >
              {k}
            </span>
          ))}
        {s.cloud && (
          <span className="rounded-full bg-purple-500/20 px-2 py-0.5">
            {c.dbCloud}: {s.cloud}
          </span>
        )}
      </div>
      {keys.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-white/50">{c.dbKeys}</p>
          <div dir="ltr" className="mt-1 flex flex-wrap gap-1">
            {keys.map((k) => (
              <code key={k} className="rounded bg-black/40 px-1.5 py-0.5 text-[11px]">
                {k}
              </code>
            ))}
          </div>
        </div>
      )}
      {!s.localStorage && <AskButton prompt={c.dbAsk} onAsk={onAsk} />}
    </Card>
  );
}

function Simple({
  found,
  foundText,
  noneText,
  ask,
  note,
  onAsk,
}: {
  found: boolean;
  foundText: string;
  noneText: string;
  ask?: string;
  note?: string;
  onAsk?: (p: string) => void;
}) {
  return (
    <Card>
      <p className="flex items-center gap-2 font-semibold">
        {found ? (
          <Check size={16} className="text-emerald-600 dark:text-emerald-400" />
        ) : (
          <span className="text-white/40">○</span>
        )}
        {found ? foundText : noneText}
      </p>
      {note && <p className="mt-2 text-xs text-white/50">{note}</p>}
      {!found && ask && onAsk && <AskButton prompt={ask} onAsk={onAsk} />}
    </Card>
  );
}

function StoragePanel({ code }: { code: string }) {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const s = codeStats(code);
  return (
    <Card>
      <Row label={c.size} value={<span dir="ltr">{formatBytes(s.bytes)}</span>} />
      <Row label={c.lines} value={s.lines.toLocaleString()} />
      <Row
        label={c.embedded}
        value={
          <span dir="ltr">
            {s.dataUrls} · {formatBytes(s.dataUrlBytes)}
          </span>
        }
      />
      <div className="pt-2 text-sm">
        <p className="text-white/55">
          {c.hosts} ({s.hosts.length})
        </p>
        <div dir="ltr" className="mt-1 flex flex-wrap gap-1">
          {s.hosts.map((h) => (
            <code key={h} className="rounded bg-black/40 px-1.5 py-0.5 text-[11px]">
              {h}
            </code>
          ))}
        </div>
      </div>
    </Card>
  );
}

function AiPanel() {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  return (
    <Card>
      <p className="flex items-center gap-2 font-semibold">
        <Bot size={16} className="text-cyan-300" /> {c.aiCovered}
      </p>
      <Row label={c.aiTier} value="Cravio Fast ⚡" />
      <p className="mt-2 text-xs text-white/50">{c.aiNoKeys}</p>
    </Card>
  );
}

function ConnectorsPanel() {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <p className="text-sm text-white/75">{c.connectorsBody}</p>
      <button
        onClick={() => setOpen(true)}
        className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
      >
        {c.connectorsOpen}
      </button>
      <SettingsDialog open={open} onOpenChange={setOpen} initialTab="building" />
    </Card>
  );
}

function SecurityPanel({ code, onFix }: { code: string; onFix: (p: string) => void }) {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const issues = securityScan(code);
  return (
    <Card>
      {issues.length === 0 ? (
        <p className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck size={16} /> {c.secClean}
        </p>
      ) : (
        <>
          <ul className="space-y-1.5">
            {issues.map((i) => (
              <li key={i.id} className="flex items-center gap-2 text-sm">
                <AlertTriangle size={15} className="text-amber-400" /> {c.secIssues[i.id]}{" "}
                <span className="ms-auto text-xs text-white/45">×{i.count}</span>
              </li>
            ))}
          </ul>
          <button
            onClick={() =>
              onFix(
                `Fix these security problems without changing features: ${issues.map((i) => i.id).join(", ")}. Never keep secret API keys in the page; load resources over https; add rel="noopener noreferrer" to target=_blank links; use textContent instead of innerHTML for user input; avoid eval and document.write.`,
              )
            }
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-3 py-2 text-sm font-semibold"
          >
            <ShieldCheck size={15} /> {c.secFix}
          </button>
        </>
      )}
    </Card>
  );
}

function SeoPanel({ code, onFix }: { code: string; onFix: (p: string) => void }) {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const s = readSeo(code);
  const v = (x: string | null) => x ?? <span className="text-amber-700 dark:text-amber-300">{c.seoMissing}</span>;
  const complete = !!(s.title && s.description && s.ogTitle && s.lang);
  return (
    <div className="space-y-4">
      <Card>
        <Row label={c.seoTitle} value={v(s.title)} />
        <Row label={c.seoDesc} value={v(s.description)} />
        <Row label="og:title" value={v(s.ogTitle)} />
        <Row label={c.seoImage} value={v(s.ogImage)} />
        <Row label={c.seoLang} value={v(s.lang)} />
      </Card>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/40">
        <div className="grid h-28 place-items-center bg-gradient-to-br from-purple-700/60 to-cyan-600/50 text-4xl">
          ⚡
        </div>
        <div className="p-3">
          <p className="text-[11px] uppercase text-white/40">cravio</p>
          <p className="truncate font-semibold">{s.ogTitle || s.title || "—"}</p>
          <p className="line-clamp-2 text-xs text-white/60">{s.description || "—"}</p>
        </div>
      </div>
      {!complete && (
        <button
          onClick={() =>
            onFix(
              'Improve SEO and the social share preview: add a clear <title>, <meta name="description">, Open Graph og:title/og:description/og:type tags, twitter:card, and the lang attribute on <html>. Do not change the design.',
            )
          }
          className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-3 py-2 text-sm font-semibold"
        >
          <Search size={15} /> {c.seoFix}
        </button>
      )}
    </div>
  );
}

function UsagePanel() {
  const { lang, locale } = useI18n();
  const c = HUB_COPY[lang];
  const creditsFn = useServerFn(getMyCredits);
  const { data, isPending } = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn() });
  if (isPending) return <Loader2 className="animate-spin text-purple-700 dark:text-purple-300" />;
  if (!data)
    return (
      <Card>
        <p className="text-sm text-white/50">{c.empty}</p>
      </Card>
    );
  const meter = (label: string, used: number, limit: number) => (
    <div className="py-2">
      <div className="flex justify-between text-sm">
        <span className="text-white/60">{label}</span>
        <span dir="ltr">
          {used.toLocaleString(locale)} / {limit.toLocaleString(locale)}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400"
          style={{ width: `${Math.min(100, (used / Math.max(1, limit)) * 100)}%` }}
        />
      </div>
    </div>
  );
  return (
    <Card>
      {data.isPro && data.month
        ? meter(c.usageMonth, data.month.used, data.month.limit)
        : meter(c.usageToday, data.day.used, data.day.limit)}
      {"bonus" in data && (data as { bonus?: number }).bonus ? (
        <Row label={c.usageBonus} value={`💎 ${(data as { bonus: number }).bonus}`} />
      ) : null}
      <button
        onClick={() => openCreditPlans({ mode: "plans" })}
        className="mt-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
      >
        {c.usagePlans}
      </button>
    </Card>
  );
}

function SettingsPanel({
  project,
  onClose,
  onNativeExport,
  onPublish,
}: {
  project: HubProject;
  onClose: () => void;
  onNativeExport: () => void;
  onPublish: () => void;
}) {
  const { lang } = useI18n();
  const c = HUB_COPY[lang];
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState(project.name);
  const updateFn = useServerFn(updateProject);
  const deleteFn = useServerFn(deleteProject);
  const exportFn = useServerFn(exportProjectZip);
  const creditsFn = useServerFn(getMyCredits);
  const { data: credits } = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn() });
  const isPro = credits?.isPro === true;
  const rename = useMutation({
    mutationFn: () => updateFn({ data: { id: project.id, name: name.trim() } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["project", project.id] });
      toast.success("✓");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: () => deleteFn({ data: { id: project.id } }),
    onSuccess: () => {
      toast.success(c.removed);
      onClose();
      void navigate({ to: "/projects" });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const zip = async () => {
    if (!isPro) {
      openCreditPlans({ mode: "plans" });
      return;
    }
    try {
      const r = await exportFn({ data: { projectId: project.id } });
      downloadProjectZip(r.fileName, r.zipBase64);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <div className="space-y-4">
      <Card>
        <label className="text-sm text-white/60">{c.rename}</label>
        <div className="mt-1 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm"
          />
          <button
            disabled={!name.trim() || name === project.name || rename.isPending}
            onClick={() => rename.mutate()}
            className="rounded-xl bg-purple-600 px-3 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {c.save}
          </button>
        </div>
        <div className="mt-3">
          <Row
            label={c.address}
            value={
              project.is_published ? (
                <span dir="ltr">/p/{project.publish_slug}</span>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    onPublish();
                  }}
                  className="text-cyan-300 underline"
                >
                  {c.publishFirst} 🌍
                </button>
              )
            }
          />
        </div>
      </Card>
      <Card>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={zip}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
          >
            <Download size={15} /> {c.exportZip}
            {!isPro && " 👑"}
          </button>
          <button
            onClick={() => {
              onClose();
              onNativeExport();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
          >
            <Smartphone size={15} /> {c.exportApp}
            {!isPro && " 👑"}
          </button>
        </div>
      </Card>
      <Card>
        <button
          onClick={async () => {
            if (await cravioConfirm(c.removeConfirm)) remove.mutate();
          }}
          disabled={remove.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600/80 px-3 py-2 text-sm font-semibold hover:bg-rose-600"
        >
          <Trash2 size={15} /> {c.remove}
        </button>
      </Card>
    </div>
  );
}
