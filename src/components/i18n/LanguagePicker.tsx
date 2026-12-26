import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Search, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { langMeta, useI18n, type Lang } from "@/lib/i18n";
import { filterLangs, pickerLangs } from "@/lib/langs";

export { filterLangs };

/**
 * A search box over a scrollable list of all languages. Enter picks the first match. Used in the
 * header popover, Settings and onboarding. Lists the public languages (and the current one).
 */
export function LanguageList({
  value,
  onPick,
  autoFocus = false,
  className = "",
  listClassName = "max-h-72",
}: {
  value: Lang;
  onPick: (l: Lang) => void;
  autoFocus?: boolean;
  className?: string;
  listClassName?: string;
}) {
  const { t, dir } = useI18n();
  const [query, setQuery] = useState("");
  const all = useMemo(() => pickerLangs(value), [value]);
  const shown = useMemo(() => filterLangs(query, all), [query, all]);
  // A short list needs no search box.
  const searchable = all.length > 8;
  const listRef = useRef<HTMLDivElement>(null);
  // Start with the current language in view (scrolling only the list, never the page).
  useEffect(() => {
    const list = listRef.current;
    const on = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !on) return;
    const top = on.offsetTop - list.offsetTop;
    // Only when it's out of view, so picking a visible language doesn't move the list.
    if (top < list.scrollTop || top + on.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = Math.max(0, top - list.clientHeight / 2 + on.offsetHeight / 2);
    }
  }, [value]);
  return (
    <div className={`flex min-h-0 flex-col gap-2 ${className}`} dir={dir}>
      {searchable && (
      <label className="relative block">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/45" />
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && shown[0]) {
              e.preventDefault();
              onPick(shown[0].code);
            }
          }}
          placeholder={t("חיפוש שפה…")}
          aria-label={t("חיפוש שפה…")}
          // 16px text keeps iOS from zooming in on focus.
          className="h-10 w-full rounded-xl border border-foreground/10 bg-foreground/[0.05] pe-9 ps-9 text-base text-foreground outline-none transition placeholder:text-foreground/40 focus:border-primary/50 focus:bg-foreground/[0.07] sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("נקה חיפוש")}
            className="absolute end-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-foreground/50 hover:bg-foreground/10 hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </label>
      )}
      <div
        ref={listRef}
        role="listbox"
        aria-label={t("שפה")}
        className={`min-h-0 overflow-y-auto overscroll-contain rounded-xl [-webkit-overflow-scrolling:touch] ${listClassName}`}
      >
        {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-foreground/50">{t("לא נמצאה שפה")}</p>}
        {shown.map((l) => {
          const on = l.code === value;
          return (
            <button
              key={l.code}
              type="button"
              role="option"
              aria-selected={on}
              onClick={() => onPick(l.code)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition ${
                on ? "bg-primary/15 font-semibold text-foreground" : "text-foreground/80 hover:bg-foreground/[0.07] hover:text-foreground"
              }`}
            >
              <span aria-hidden className="text-lg leading-none">{l.flag}</span>
              <span className="min-w-0 flex-1">
                {/* bdi: each name keeps its own direction but lines up with the list. */}
                <span className="block truncate">
                  <bdi dir={l.dir} lang={l.code}>{l.label}</bdi>
                </span>
                {l.english !== l.label && (
                  <span className="block truncate text-[11px] font-normal text-foreground/45">
                    <bdi dir="ltr">{l.english}</bdi>
                  </span>
                )}
              </span>
              {on && <Check className="h-4 w-4 shrink-0 text-primary" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The header language button: globe (+ current name unless compact) opening the searchable list. */
export function LanguageSwitcher({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const active = langMeta(lang);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        title={t("שפה")}
        aria-label={`${t("שפה")}: ${active.label}`}
        className={
          compact
            ? `home-glass grid h-10 w-10 shrink-0 place-items-center rounded-full text-foreground/80 transition hover:text-foreground hover:shadow-[0_0_16px_-2px_var(--primary)] ${className}`
            : `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-card px-2 py-1.5 text-sm font-semibold transition hover:-translate-y-0.5 sm:px-3 ${className}`
        }
      >
        <Globe className={compact ? "h-[18px] w-[18px]" : "h-4 w-4"} />
        {!compact && (
          <>
            <bdi dir={active.dir} className="max-w-[9rem] truncate">{active.label}</bdi>
            <ChevronDown className="h-3.5 w-3.5" />
          </>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        className="z-[120] w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-white/10 bg-[#140d24]/95 p-2 text-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6),0_0_30px_-12px_rgba(168,85,247,0.45)] backdrop-blur-2xl"
      >
        <LanguageList
          value={lang}
          autoFocus={typeof window !== "undefined" && !!window.matchMedia?.("(pointer: fine)").matches}
          listClassName="max-h-[min(22rem,55vh)]"
          onPick={(l) => {
            setLang(l);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
