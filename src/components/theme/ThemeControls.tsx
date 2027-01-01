import { useEffect, useState } from "react";
import { Check, Moon, Sun, SunMoon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SlidingPill } from "@/components/builder/SlidingPill";
import { useI18n } from "@/lib/i18n";
import { THEME_EVENT, getTheme, resolveTheme, setTheme, themeCopy, type ResolvedTheme, type ThemeMode } from "@/lib/theme";

/** The chosen mode and what shows now; follows changes made anywhere in the app. */
export function useTheme(): { mode: ThemeMode; resolved: ResolvedTheme; set: (m: ThemeMode) => void } {
  const [mode, setMode] = useState<ThemeMode>("system");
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

/**
 * The top-bar appearance button: a small menu with Dark, Light and Auto (follows the device, the
 * default). Its icon shows the choice: sun or moon, or a sun-moon for Auto.
 */
export function ThemeToggleButton({ className = "", onChange }: { className?: string; onChange?: (m: ThemeMode) => void }) {
  const { lang, dir } = useI18n();
  const tc = themeCopy(lang);
  const { mode, resolved, set } = useTheme();
  const choose = (m: ThemeMode) => {
    set(m);
    onChange?.(m);
  };
  const items: { id: ThemeMode; label: string; Icon: typeof Sun }[] = [
    { id: "system", label: tc.system, Icon: SunMoon },
    { id: "light", label: tc.light, Icon: Sun },
    { id: "dark", label: tc.dark, Icon: Moon },
  ];
  return (
    <DropdownMenu dir={dir} modal={false}>
      <DropdownMenuTrigger
        aria-label={tc.menu}
        title={tc.menu}
        className={`home-glass grid h-10 w-10 shrink-0 place-items-center rounded-full text-foreground/80 transition hover:text-foreground hover:shadow-[0_0_16px_-2px_var(--primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
      >
        {mode === "system" ? (
          <SunMoon className="h-[18px] w-[18px] text-cyan-600 drop-shadow-[0_0_6px_rgba(34,211,238,.5)] dark:text-cyan-300" />
        ) : resolved === "dark" ? (
          <Moon className="h-[18px] w-[18px] text-purple-700 dark:text-purple-300 drop-shadow-[0_0_6px_rgba(168,85,247,.6)]" />
        ) : (
          <Sun className="h-[18px] w-[18px] text-amber-500 drop-shadow-[0_0_6px_rgba(252,211,77,.7)]" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        collisionPadding={12}
        className="w-52 rounded-2xl border border-white/10 bg-[#140d24]/95 p-1.5 text-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6),0_0_30px_-12px_rgba(168,85,247,0.45)] backdrop-blur-2xl"
      >
        <DropdownMenuLabel className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-white/55">{tc.title}</DropdownMenuLabel>
        {items.map(({ id, label, Icon }) => (
          <DropdownMenuItem
            key={id}
            onSelect={() => choose(id)}
            aria-checked={mode === id}
            role="menuitemradio"
            className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-sm text-white/85 focus:bg-white/10 data-[highlighted]:bg-white/10"
          >
            <Icon className="h-4 w-4 text-white/60" />
            <span className="flex-1">{label.replace(/^\S+\s/, "")}</span>
            {mode === id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        <p className="px-2.5 pb-1.5 pt-1 text-[11px] leading-snug text-white/45">{tc.hint}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
