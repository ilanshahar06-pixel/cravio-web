import * as Menu from "@radix-ui/react-dropdown-menu";
import { useState } from "react";
import { Check, ChevronDown, ExternalLink, Link2, Monitor, RotateCw, Smartphone, Tablet, Sun, Moon } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { nextPreviewTheme, type PreviewDevice, type PreviewTheme } from "@/lib/preview-controls";
import { browserCopy, screenPath } from "@/lib/preview-browser";
import type { Screen } from "@/lib/canvas/screens";

const iconBtn =
  "grid h-8 w-8 shrink-0 place-items-center rounded-full text-foreground/65 outline-none transition hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-purple-400 disabled:pointer-events-none disabled:opacity-35";
const item =
  "flex w-full cursor-pointer select-none items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-foreground/85 outline-none transition-colors data-[highlighted]:bg-foreground/10 data-[highlighted]:text-foreground";

/**
 * A browser bar above the preview: device size, a refresh and the path of the screen on show
 * (its menu switches screens or copies the link), and a button that pops the creation out.
 */
export function PreviewAddressBar({
  lang,
  dir,
  showDevices,
  device,
  onDevice,
  screens,
  activeScreen,
  onScreen,
  onRefresh,
  onCopyLink,
  onPopOut,
  shortcuts,
  theme,
  onTheme,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  showDevices: boolean;
  device: PreviewDevice;
  onDevice: (d: PreviewDevice) => void;
  screens: Screen[];
  activeScreen: string | null;
  onScreen: (id: string) => void;
  onRefresh: () => void;
  onCopyLink: () => void;
  /** Absent when the creation may not leave the guarded preview. */
  onPopOut?: () => void;
  shortcuts: boolean;
  /** The creation's light / dark preview, one tap from the device sizes. */
  theme?: PreviewTheme;
  onTheme?: (t: PreviewTheme) => void;
}) {
  const c = browserCopy(lang);
  const [spin, setSpin] = useState(0);
  const first = screens[0]?.id ?? null;
  const path = screenPath(activeScreen, first);
  const glass = "rounded-full border border-foreground/10 bg-[#120d1f]/80 shadow-lg shadow-black/40 backdrop-blur-xl";

  const deviceButton = (d: PreviewDevice, Icon: typeof Monitor, label: string, key: string) => (
    <button
      type="button"
      onClick={() => onDevice(d)}
      aria-pressed={device === d}
      aria-label={label}
      title={shortcuts ? `${label} (${key})` : label}
      className={`grid h-8 w-8 place-items-center rounded-full transition ${device === d ? "bg-purple-500/30 text-foreground shadow-[0_0_14px_rgba(168,85,247,0.6)] ring-1 ring-purple-400/60" : "text-foreground/55 hover:bg-foreground/10 hover:text-foreground"}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );

  return (
    <div role="toolbar" aria-label={c.bar} dir={dir} className="flex min-w-0 max-w-full flex-wrap items-center justify-center gap-1.5 text-foreground">
      {showDevices && (
        <div className={`flex shrink-0 items-center gap-0.5 p-0.5 ${glass}`}>
          {deviceButton("desktop", Monitor, c.desktop, "1")}
          {deviceButton("tablet", Tablet, c.tablet, "3")}
          {deviceButton("phone", Smartphone, c.phone, "2")}
        </div>
      )}

      {theme && onTheme && (
        <div className={`flex shrink-0 items-center p-0.5 ${glass}`}>
            {theme && onTheme && (
              <button
                type="button"
                onClick={() => onTheme(nextPreviewTheme(theme, typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches))}
                aria-label={theme === "light" ? c.dark : c.light}
                title={theme === "light" ? c.dark : c.light}
                className="grid h-8 w-8 place-items-center rounded-full text-foreground/55 transition hover:bg-foreground/10 hover:text-foreground"
              >
                {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
            )}
        </div>
      )}

      <div dir="ltr" className={`flex min-w-[140px] max-w-full flex-1 items-center gap-0.5 p-0.5 sm:w-72 sm:flex-none ${glass} transition hover:border-purple-400/30`}>
        <button
          type="button"
          onClick={() => {
            setSpin((n) => n + 1);
            onRefresh();
          }}
          aria-label={c.refresh}
          title={c.refresh}
          className={iconBtn}
        >
          <RotateCw className="h-4 w-4 transition-transform duration-500" style={{ transform: `rotate(${spin * 360}deg)` }} />
        </button>
        <Menu.Root dir={dir} modal={false}>
          <Menu.Trigger
            aria-label={`${c.address}: ${path}`}
            className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-full px-3 text-start font-mono text-xs text-foreground/80 outline-none transition hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-purple-400 data-[state=open]:bg-foreground/10"
          >
            <span className="min-w-0 flex-1 truncate">{path}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-foreground/50" aria-hidden />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              align="center"
              sideOffset={8}
              collisionPadding={12}
              className="z-[90] w-64 rounded-2xl border border-foreground/10 bg-[#120d1f]/95 p-1.5 text-foreground shadow-[0_18px_50px_rgba(0,0,0,0.55),0_0_30px_rgba(168,85,247,0.18)] backdrop-blur-xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
            >
              {screens.length > 1 && (
                <>
                  <Menu.Label className="px-2.5 pb-1 pt-0.5 text-[10px] font-bold uppercase tracking-widest text-foreground/40">
                    {c.screens}
                  </Menu.Label>
                  {screens.map((s, i) => {
                    const on = (activeScreen ?? first) === s.id;
                    return (
                      <Menu.Item key={s.id} className={item} onSelect={() => onScreen(s.id)}>
                        <span dir="ltr" className="font-mono text-xs text-cyan-200/90">
                          {screenPath(s.id, first)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-foreground/60">{i === 0 ? c.home : s.label}</span>
                        {on && <Check className="h-4 w-4 text-purple-300" />}
                      </Menu.Item>
                    );
                  })}
                  <Menu.Separator className="my-1.5 h-px bg-foreground/10" />
                </>
              )}
              <Menu.Item className={item} onSelect={onCopyLink}>
                <Link2 className="h-4 w-4 text-purple-300" />
                {c.copyLink}
              </Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      </div>

      {onPopOut && (
        <button
          type="button"
          onClick={onPopOut}
          aria-label={c.popOut}
          title={c.popOut}
          className={`${iconBtn} h-9 w-9 border border-foreground/10 bg-[#120d1f]/80 shadow-lg shadow-black/40 backdrop-blur-xl hover:border-cyan-300/40 hover:text-cyan-600 dark:hover:text-cyan-200`}
        >
          <ExternalLink className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
