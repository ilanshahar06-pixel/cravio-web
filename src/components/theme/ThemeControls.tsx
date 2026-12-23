import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { SlidingPill } from "@/components/builder/SlidingPill";
import { useI18n } from "@/lib/i18n";
import { THEME_EVENT, getTheme, resolveTheme, setTheme, themeCopy, toggledTheme, type ResolvedTheme, type ThemeMode } from "@/lib/theme";

/** The chosen mode and what shows now; follows changes made anywhere in the app. */
export function useTheme(): { mode: ThemeMode; resolved: ResolvedTheme; set: (m: ThemeMode) => void } {
  const [mode, setMode] = useState<ThemeMode>("dark");
  const [resolved, setResolved] = useState<ResolvedTheme>("dark");
  useEffect(() => {
    const sync = () => {
      const m = getTheme();
      setMode(m);
      setResolved(document.documentElement.classList.contains("light") ? "light" : resolveTheme(m, true));
    };
    sync();
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return { mode, resolved, set: setTheme };
}

/** Dark / Light / Auto as a sliding neon pill (Settings). */
export function ThemeSwitcher({ onChange, className = "" }: { onChange?: (m: ThemeMode) => void; className?: string }) {
  const { lang } = useI18n();
  const tc = themeCopy(lang);
  const { mode, set } = useTheme();
  return (
    <SlidingPill
      label={tc.title}
      value={mode}
      className={className}
      onChange={(m) => {
        set(m);
        onChange?.(m);
      }}
      options={[
        { id: "dark", label: tc.dark },
        { id: "light", label: tc.light },
        { id: "system", label: tc.system },
      ]}
    />
  );
}

/** One tap between light and dark (top bar). */
export function ThemeToggleButton({ className = "", onChange }: { className?: string; onChange?: (m: ThemeMode) => void }) {
  const { lang } = useI18n();
  const tc = themeCopy(lang);
  const { resolved, set } = useTheme();
  const label = resolved === "dark" ? tc.toLight : tc.toDark;
  return (
    <button
      type="button"
      onClick={() => {
        const next = toggledTheme(resolved);
        set(next);
        onChange?.(next);
      }}
      aria-label={label}
      title={label}
      className={`home-glass grid h-10 w-10 shrink-0 place-items-center rounded-full text-foreground/80 transition hover:text-foreground hover:shadow-[0_0_16px_-2px_var(--primary)] ${className}`}
    >
      {resolved === "dark" ? <Sun className="h-[18px] w-[18px] text-amber-300 drop-shadow-[0_0_6px_rgba(252,211,77,.7)]" /> : <Moon className="h-[18px] w-[18px] text-purple drop-shadow-[0_0_6px_rgba(168,85,247,.6)]" />}
    </button>
  );
}
