import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  Pencil,
  Save,
  ShieldCheck,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Lang } from "@/lib/i18n";
import { splitCopy } from "@/lib/split/copy";
import { splitCode, type CodeTab } from "@/lib/split/split";
import { autoFix, checkCode } from "@/lib/split/guard";
import { highlight, TOKEN_CLASS, type Token } from "@/lib/split/highlight";
import { playSystemSound } from "@/lib/sound";

/** Highlighting stops above this size, so typing stays smooth in very large creations. */
const HIGHLIGHT_LIMIT = 80_000;

const TABS: CodeTab[] = ["html", "css", "js", "full"];
const mono = "font-mono text-xs leading-5 [tab-size:2]";

function Tokens({ tokens }: { tokens: Token[] }) {
  return (
    <>
      {tokens.map((t, i) =>
        t.k === "plain" ? (
          t.v
        ) : (
          <span key={i} className={TOKEN_CLASS[t.k]}>
            {t.v}
          </span>
        ),
      )}
    </>
  );
}

function lineNumbers(text: string): string {
  const n = text.split("\n").length;
  return Array.from({ length: n }, (_, i) => i + 1).join("\n");
}

/**
 * The creation's code: HTML, CSS, JavaScript and Full Code tabs with syntax colours and copy.
 * Pro accounts edit the full code here, checked by Smart Code Guard before Save & Rebuild.
 */
export function CodeWorkbench({
  code,
  lang,
  isPro,
  onSave,
  onUpgrade,
  onClose,
  className = "",
}: {
  code: string;
  lang: Lang;
  isPro: boolean;
  /** Saves the code; resolves with whether anything changed. */
  onSave: (code: string) => Promise<{ saved: boolean }>;
  onUpgrade: () => void;
  onClose?: () => void;
  className?: string;
}) {
  const c = splitCopy(lang);
  const [tab, setTab] = useState<CodeTab>("full");
  const [draft, setDraft] = useState<string | null>(null);
  // The language row scrolls sideways; the chosen language is always brought into view.
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = tabsRef.current;
    if (!box) return;
    const center = (smooth: boolean) => {
      const on = box.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!on || !box.clientWidth) return;
      const left = Math.max(0, on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2);
      box.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
    };
    center(true);
    // The code view can mount hidden; center again once it gets its size.
    const ro = new ResizeObserver(() => center(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [tab]);
  const [saving, setSaving] = useState(false);
  const [justFixed, setJustFixed] = useState(false);
  const source = draft ?? code;
  const parts = useMemo(() => splitCode(source), [source]);
  const shown = parts[tab];
  const issues = useMemo(() => (draft === null ? [] : checkCode(draft)), [draft]);
  const fixable = issues.some((i) => i.fixable);
  const editing = draft !== null && tab === "full";
  const tokens = useMemo(
    () =>
      shown.length <= HIGHLIGHT_LIMIT
        ? highlight(shown, tab === "css" ? "css" : tab === "js" ? "js" : "html")
        : [{ k: "plain" as const, v: shown }],
    [shown, tab],
  );
  const gutterRef = useRef<HTMLPreElement>(null);
  const overlayRef = useRef<HTMLPreElement>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shown);
      toast.success(c.copied, { duration: 1400 });
    } catch {
      toast.error("✗");
    }
  };

  const save = async () => {
    if (draft === null || !draft.trim() || saving) return;
    setSaving(true);
    try {
      const r = await onSave(draft);
      if (r.saved) {
        playSystemSound("success");
        toast.success(c.saved);
      } else toast(c.unchanged);
      setDraft(null);
      setJustFixed(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "✗");
    } finally {
      setSaving(false);
    }
  };

  const chip = (on: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${on ? "bg-white/[0.12] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]" : "text-muted-foreground hover:bg-white/5 hover:text-white"}`;
  const btn =
    "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-3 text-xs text-muted-foreground backdrop-blur-xl transition hover:bg-white/10 hover:text-white disabled:opacity-50";

  return (
    <div
      dir="ltr"
      className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d0914]/90 text-purple-200 backdrop-blur-xl ${className}`}
    >
      {/* Tabs and actions */}
      {/* One row: the languages scroll sideways, the actions stay put. It never wraps. */}
      <div className="flex shrink-0 flex-nowrap items-center gap-2 border-b border-white/10 px-2.5 py-2">
        <div ref={tabsRef} className="relative min-w-0 flex-1 overflow-x-auto scrollbar-none">
          <div
            role="tablist"
            className="flex w-max flex-nowrap items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.03] p-0.5"
          >
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={chip(tab === t)}
              >
                {c.tabs[t]}
              </button>
            ))}
          </div>
        </div>
        <span className="hidden shrink-0 text-[11px] text-white/35 lg:inline">
          {c.lines(source.split("\n").length.toLocaleString())}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void copy()}
            className={btn}
            disabled={!shown}
            aria-label={c.copy}
            title={c.copy}
          >
            <Copy className="h-3.5 w-3.5" /> <span className="max-sm:hidden">{c.copy}</span>
          </button>
          {draft === null && (
            <button
              type="button"
              onClick={() => {
                if (!isPro) return onUpgrade();
                setDraft(code);
                setTab("full");
              }}
              className={`${btn} ${isPro ? "border-purple-400/30 text-purple-100" : ""}`}
              aria-label={isPro ? c.edit : c.editPro}
              title={isPro ? c.edit : c.editPro}
            >
              <Pencil className="h-3.5 w-3.5" />{" "}
              <span className="max-sm:hidden">{isPro ? c.edit : c.editPro}</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="✕"
              className={`${btn} w-8 justify-center px-0`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Code */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <pre
          ref={gutterRef}
          aria-hidden
          className={`${mono} w-11 shrink-0 select-none overflow-hidden border-e border-white/5 bg-black/20 py-3 pe-2 text-end text-white/25`}
        >
          {lineNumbers(shown)}
        </pre>
        {editing ? (
          <div className="relative min-w-0 flex-1">
            {draft!.length <= HIGHLIGHT_LIMIT && (
              <pre
                ref={overlayRef}
                aria-hidden
                className={`${mono} pointer-events-none absolute inset-0 overflow-hidden whitespace-pre p-3 pb-8`}
              >
                <Tokens tokens={tokens} />
                {"\n"}
              </pre>
            )}
            <textarea
              value={draft!}
              onChange={(e) => {
                setDraft(e.target.value);
                setJustFixed(false);
              }}
              onScroll={(e) => {
                const t = e.currentTarget;
                if (gutterRef.current) gutterRef.current.scrollTop = t.scrollTop;
                if (overlayRef.current) {
                  overlayRef.current.scrollTop = t.scrollTop;
                  overlayRef.current.scrollLeft = t.scrollLeft;
                }
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "s") {
                  e.preventDefault();
                  void save();
                } else if (e.key === "Tab") {
                  e.preventDefault();
                  const t = e.currentTarget;
                  const { selectionStart: a, selectionEnd: b } = t;
                  const next = draft!.slice(0, a) + "  " + draft!.slice(b);
                  setDraft(next);
                  requestAnimationFrame(() => t.setSelectionRange(a + 2, a + 2));
                }
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              aria-label={c.edit}
              className={`${mono} absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-3 pb-8 caret-purple-200 outline-none selection:bg-purple-500/40 ${draft!.length <= HIGHLIGHT_LIMIT ? "text-transparent" : "text-purple-200"}`}
            />
          </div>
        ) : (
          <pre
            onScroll={(e) => {
              if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
            }}
            className={`${mono} min-w-0 flex-1 overflow-auto overscroll-contain whitespace-pre p-3 pb-8`}
          >
            {shown ? <Tokens tokens={tokens} /> : <span className="text-white/35">{c.empty}</span>}
          </pre>
        )}
      </div>

      {/* Editing: Smart Code Guard and saving */}
      {draft !== null && (
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-2.5 py-2">
          {tab !== "full" ? (
            <span className="text-xs text-white/50">{c.editInFull}</span>
          ) : issues.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] text-emerald-200">
              {justFixed ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              {justFixed ? c.fixed : c.guardOk}
            </span>
          ) : (
            <div
              role="alert"
              className="flex min-w-0 max-w-full items-center gap-2 rounded-2xl border border-amber-400/50 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-100 shadow-[0_0_16px_rgba(245,158,11,.3)]"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="min-w-0">
                <b className="font-semibold">{c.guardTitle}: </b>
                {c.issues[issues[0]!.code](issues[0]!.detail)}
                {issues.length > 1 && ` (+${issues.length - 1})`}
              </span>
              {fixable && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft(autoFix(draft));
                    setJustFixed(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/50 bg-amber-400/20 px-2.5 py-1 font-semibold text-amber-50 transition hover:bg-amber-400/30"
                >
                  <Wand2 className="h-3 w-3" /> {c.autoFix}
                </button>
              )}
            </div>
          )}
          <div className="ms-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setJustFixed(false);
              }}
              className={btn}
            >
              {c.cancel}
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || !draft.trim()}
              className={`${btn} border-purple-400/40 bg-gradient-to-r from-purple-600/80 to-cyan-500/70 text-white hover:brightness-110`}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? c.saving : issues.length ? c.saveAnyway : c.saveRebuild}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
