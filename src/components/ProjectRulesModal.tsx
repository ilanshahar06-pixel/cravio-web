import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ScrollText, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { getProjectRules, saveProjectRules } from "@/lib/projects.functions";
import { quickCopy } from "@/lib/quick/copy";
import { MAX_RULES, cleanRules, readLocalRules, writeLocalRules } from "@/lib/quick/rules";

/** Read the creation's rules (from the cloud, else this device). */
export function useProjectRules(projectId: string) {
  const getFn = useServerFn(getProjectRules);
  const [rules, setRules] = useState("");
  const [ready, setReady] = useState(true);
  useEffect(() => {
    const local = readLocalRules(window.localStorage, projectId);
    setRules(local);
    getFn({ data: { projectId } })
      .then((r) => {
        setReady(r.ready);
        if (r.rules) {
          setRules(r.rules);
          writeLocalRules(window.localStorage, projectId, r.rules);
        }
      })
      .catch(() => {});
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps
  return { rules, setRules, ready };
}

/** Custom instructions kept with the creation and added to every build and advisory question. */
export function ProjectRulesModal({
  projectId,
  open,
  onClose,
  rules,
  onSaved,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
  rules: string;
  onSaved: (rules: string) => void;
}) {
  const { lang, dir } = useI18n();
  const c = quickCopy(lang).rules;
  const saveFn = useServerFn(saveProjectRules);
  const [text, setText] = useState(rules);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setText(rules);
  }, [open, rules]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);
  if (!open) return null;

  const save = async () => {
    const value = cleanRules(text);
    setBusy(true);
    // The device keeps a copy, so the rules apply even before the cloud column exists.
    writeLocalRules(window.localStorage, projectId, value);
    try {
      const r = await saveFn({ data: { projectId, rules: value } });
      toast.success(r.saved ? c.saved : c.savedLocal);
    } catch {
      toast.success(c.savedLocal);
    } finally {
      setBusy(false);
    }
    onSaved(value);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        dir={dir}
        role="dialog"
        aria-modal="true"
        aria-label={c.title}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-purple-500/40 bg-[#0e0919]/95 p-5 text-white shadow-[0_0_40px_rgba(124,58,237,.35)] backdrop-blur-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-lg">
            <ScrollText className="h-5 w-5 text-cyan-300" aria-hidden /> {c.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="✕"
            className="rounded-full p-1.5 text-white/60 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-white/60">{c.body}</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_RULES))}
          placeholder={c.placeholder}
          rows={6}
          autoFocus
          className="mt-3 w-full resize-y rounded-xl border border-white/15 bg-white/5 p-3 text-[15px] leading-7 outline-none focus:border-purple-400/70"
        />
        <div className="mt-1 flex flex-wrap gap-1.5">
          {c.examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setText((t) => (t.trim() ? `${t.trim()}\n${ex}` : ex))}
              className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-white/70 transition hover:border-purple-400/60 hover:text-white"
            >
              + {ex}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-[11px] text-white/40" dir="ltr">
            {text.length}/{MAX_RULES}
          </span>
          <div className="flex gap-2">
            {text && (
              <button
                type="button"
                onClick={() => setText("")}
                className="rounded-xl border border-white/15 px-3 py-2 text-sm text-white/70 hover:bg-white/10"
              >
                {c.clear}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void save()}
              className="rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 text-sm font-bold disabled:opacity-50"
            >
              {c.save}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
