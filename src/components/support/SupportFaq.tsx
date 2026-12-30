import { useId, useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { FAQ_CATEGORIES, FAQ_COPY, filterFaq, type FaqCategory } from "@/lib/support/faq";

/** Support FAQ: free search, category chips and one answer open at a time (no database). */
export function SupportFaq() {
  const { lang } = useI18n();
  const c = FAQ_COPY[lang] ?? FAQ_COPY.en;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<FaqCategory | "all">("all");
  const [open, setOpen] = useState<string | null>(null);
  const shown = useMemo(() => filterFaq(c.items, q, cat), [c.items, q, cat]);
  const base = useId();
  return (
    <section aria-labelledby={`${base}-h`} className="space-y-3">
      <h2 id={`${base}-h`} className="text-lg font-semibold">{c.title}</h2>
      <label className="glass flex items-center gap-2 rounded-full px-4 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQ("")}
          placeholder={c.search}
          aria-label={c.search}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label="×" className="grid h-6 w-6 place-items-center rounded-full text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </label>
      <div role="radiogroup" aria-label={c.title} className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {(["all", ...FAQ_CATEGORIES] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={cat === k}
            onClick={() => setCat(k)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${cat === k ? "border-primary/50 bg-primary/15 text-foreground" : "border-border bg-foreground/[0.03] text-muted-foreground hover:text-foreground"}`}
          >
            {k === "all" ? c.all : c.cats[k]}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="glass rounded-2xl px-5 py-6 text-center text-sm text-muted-foreground">{c.empty}</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((f) => {
            const isOpen = open === f.id;
            const panel = `${base}-${f.id}`;
            return (
              <li key={f.id} className="glass overflow-hidden rounded-2xl">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panel}
                  onClick={() => setOpen(isOpen ? null : f.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start font-medium transition hover:bg-foreground/[0.03]"
                >
                  <span className="min-w-0">{f.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <p id={panel} className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{c.stillNeed}</p>
    </section>
  );
}
