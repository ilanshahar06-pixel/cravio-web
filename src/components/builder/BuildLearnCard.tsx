import { useEffect, useState } from "react";
import { GraduationCap, Wand2 } from "lucide-react";
import type { Lang } from "@/lib/langs";
import { BUILD_LEARN_EVENT, LEARN_COPY, learnCard, readBuildLearn } from "@/lib/build-learn";

/** Whether Build & Learn is on; false until hydrated, then follows Settings live. */
export function useBuildLearn(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(readBuildLearn());
    const sync = () => setOn(readBuildLearn());
    window.addEventListener(BUILD_LEARN_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(BUILD_LEARN_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return on;
}

/** The plain-language "what was just built" card shown after a build when Build & Learn is on. */
export function BuildLearnCard({ lang, code, summary, onTry }: { lang: Lang; code: string; summary?: string; onTry?: (text: string) => void }) {
  const c = LEARN_COPY[lang];
  const card = learnCard(code, lang, summary);
  return (
    <aside aria-label={c.title} className="mt-3 rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-400/10 via-card/60 to-cyan-400/10 p-3 backdrop-blur-xl">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <GraduationCap className="h-4 w-4 text-emerald-500" /> {c.title}
      </div>
      <ul className="mt-2 space-y-1.5 text-[13px] leading-6 text-foreground/85">
        {card.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-background/50 px-3 py-2 text-[13px]">
        <span className="min-w-0 flex-1" dir="auto">💡 {card.tweak}</span>
        {onTry && (
          <button type="button" onClick={() => onTry(card.tweak)} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1 text-xs font-semibold text-foreground transition hover:bg-emerald-400/20">
            <Wand2 className="h-3.5 w-3.5" /> {c.tryIt}
          </button>
        )}
      </div>
    </aside>
  );
}
