import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  Check,
  Crosshair,
  Maximize2,
  Minimize2,
  Monitor,
  MoreHorizontal,
  Smartphone,
  Tablet,
  Moon,
  Sun,
  SunMoon,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { PREVIEW_THEMES, type PreviewDevice, type PreviewTheme } from "@/lib/preview-controls";
import { localized } from "@/lib/langs";

const COPY: Record<
  Lang,
  {
    controls: string;
    desktop: string;
    phone: string;
  tablet: string;
    more: string;
    inspect: string;
    stopInspect: string;
    fullscreen: string;
    minimize: string;
    theme: string;
    themes: Record<PreviewTheme, string>;
    shortcuts: string;
  }
> = localized({
  he: {
    controls: "פקדי התצוגה המקדימה",
    desktop: "מחשב",
    phone: "טלפון",
    tablet: "טאבלט",
    more: "עוד אפשרויות",
    inspect: "בחירת אלמנט",
    stopInspect: "ביטול בחירת אלמנט",
    fullscreen: "מסך מלא",
    minimize: "יציאה ממסך מלא",
    theme: "ערכת נושא",
    themes: { auto: "אוטומטי", light: "בהיר", dark: "כהה" },
    shortcuts: "קיצורי מקלדת",
  },
  en: {
    controls: "Preview controls",
    desktop: "Desktop",
    phone: "Phone",
    tablet: "Tablet",
    more: "More options",
    inspect: "Inspect element",
    stopInspect: "Stop inspecting",
    fullscreen: "Fullscreen",
    minimize: "Exit fullscreen",
    theme: "Theme",
    themes: { auto: "Auto", light: "Light", dark: "Dark" },
    shortcuts: "Keyboard shortcuts",
  },
  ar: {
    controls: "أدوات المعاينة",
    desktop: "حاسوب",
    phone: "هاتف",
    tablet: "جهاز لوحي",
    more: "خيارات إضافية",
    inspect: "تحديد عنصر",
    stopInspect: "إيقاف تحديد العنصر",
    fullscreen: "ملء الشاشة",
    minimize: "الخروج من ملء الشاشة",
    theme: "المظهر",
    themes: { auto: "تلقائي", light: "فاتح", dark: "داكن" },
    shortcuts: "اختصارات لوحة المفاتيح",
  },
  ru: {
    controls: "Управление предпросмотром",
    desktop: "Компьютер",
    phone: "Телефон",
    tablet: "Планшет",
    more: "Ещё",
    inspect: "Выбрать элемент",
    stopInspect: "Отменить выбор",
    fullscreen: "Во весь экран",
    minimize: "Выйти из полноэкранного режима",
    theme: "Тема",
    themes: { auto: "Авто", light: "Светлая", dark: "Тёмная" },
    shortcuts: "Горячие клавиши",
  },
  es: {
    controls: "Controles de la vista previa",
    desktop: "Escritorio",
    phone: "Teléfono",
    tablet: "Tableta",
    more: "Más opciones",
    inspect: "Inspeccionar elemento",
    stopInspect: "Dejar de inspeccionar",
    fullscreen: "Pantalla completa",
    minimize: "Salir de pantalla completa",
    theme: "Tema",
    themes: { auto: "Automático", light: "Claro", dark: "Oscuro" },
    shortcuts: "Atajos de teclado",
  },
});

const THEME_ICON: Record<PreviewTheme, typeof Sun> = { auto: SunMoon, light: Sun, dark: Moon };

const item =
  "group flex w-full cursor-pointer select-none items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-white/85 outline-none transition-colors data-[highlighted]:bg-white/10 data-[highlighted]:text-white data-[disabled]:pointer-events-none data-[disabled]:opacity-40";
const kbd =
  "ms-auto rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/50";

/** The builder's frosted-glass island over the preview: device size, the canvas size and the inspect state. */
export function PreviewFloatingControls({
  lang,
  dir,
  showDevices,
  device,
  onDevice,
  picking,
  onTogglePick,
  shortcuts,
  extra,
  className = "",
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  showDevices: boolean;
  device: PreviewDevice;
  onDevice: (d: PreviewDevice) => void;
  picking: boolean;
  onTogglePick: () => void;
  shortcuts: boolean;
  /** Shown in the pill, e.g. a fixed canvas size. */
  extra?: React.ReactNode;
  className?: string;
}) {
  const c = COPY[lang] ?? COPY.en;
  if (!showDevices && !extra && !picking) return null;
  const deviceButton = (d: PreviewDevice, Icon: typeof Monitor, label: string, key: string) => (
    <button
      type="button"
      onClick={() => onDevice(d)}
      aria-pressed={device === d}
      title={shortcuts ? `${label} (${key})` : label}
      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${device === d ? "bg-purple-500/30 text-white shadow-[0_0_14px_rgba(168,85,247,0.65)] ring-1 ring-purple-400/60" : "text-white/60 hover:bg-white/10 hover:text-white"}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
  const sep = <span className="mx-0.5 h-4 w-px bg-white/15 last:hidden" aria-hidden />;

  return (
    <div
      role="toolbar"
      aria-label={c.controls}
      dir={dir}
      className={`flex items-center gap-1 rounded-full border border-white/10 bg-[#120d1f]/80 px-1.5 py-1 text-white shadow-lg shadow-black/40 backdrop-blur-xl ${className}`}
    >
      {showDevices && (
        <>
          {deviceButton("desktop", Monitor, c.desktop, "1")}
          {deviceButton("tablet", Tablet, c.tablet, "3")}
          {deviceButton("phone", Smartphone, c.phone, "2")}
          {(extra || picking) && sep}
        </>
      )}
      {extra && (
        <>
          <span className="px-2 text-xs font-semibold text-white/75">{extra}</span>
          {picking && sep}
        </>
      )}
      {picking && (
        <button
          type="button"
          onClick={onTogglePick}
          className="flex items-center gap-1.5 rounded-full bg-purple-500/30 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-purple-400/60 animate-pulse"
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{c.stopInspect}</span>
        </button>
      )}
    </div>
  );
}

/** The ••• menu of the preview: fullscreen, the preview's theme and keyboard shortcuts. */
export function PreviewMoreMenu({
  lang,
  dir,
  fullscreen,
  onToggleFullscreen,
  theme,
  onTheme,
  shortcuts,
  onShortcuts,
  triggerClassName,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  theme: PreviewTheme;
  onTheme: (t: PreviewTheme) => void;
  shortcuts: boolean;
  onShortcuts: (on: boolean) => void;
  triggerClassName?: string;
}) {
  const c = COPY[lang] ?? COPY.en;
  return (
    <Menu.Root dir={dir} modal={false}>
      <Menu.Trigger
        aria-label={c.more}
        title={c.more}
        className={
          triggerClassName ??
          "grid h-7 w-7 place-items-center rounded-full text-white/70 outline-none transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-purple-400 data-[state=open]:bg-white/15 data-[state=open]:text-white"
        }
      >
        <MoreHorizontal className="h-4 w-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          side="top"
          sideOffset={10}
          collisionPadding={12}
          className="z-[90] w-60 origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-2xl border border-white/10 bg-[#120d1f]/90 p-1.5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.55),0_0_30px_rgba(168,85,247,0.18)] backdrop-blur-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <Menu.CheckboxItem
            className={item}
            checked={fullscreen}
            onCheckedChange={onToggleFullscreen}
          >
            {fullscreen ? (
              <Minimize2 className="h-4 w-4 text-purple-300" />
            ) : (
              <Maximize2 className="h-4 w-4 text-purple-300" />
            )}
            {fullscreen ? c.minimize : c.fullscreen}
            {shortcuts ? (
              <span className={kbd}>F</span>
            ) : (
              <Menu.ItemIndicator className="ms-auto">
                <Check className="h-4 w-4" />
              </Menu.ItemIndicator>
            )}
          </Menu.CheckboxItem>
          <Menu.Separator className="my-1.5 h-px bg-white/10" />
          <Menu.Label className="px-2.5 pb-1 pt-0.5 text-[10px] font-bold uppercase tracking-widest text-white/40">
            {c.theme}
          </Menu.Label>
          <Menu.RadioGroup value={theme} onValueChange={(v) => onTheme(v as PreviewTheme)}>
            {PREVIEW_THEMES.map((th) => {
              const Icon = THEME_ICON[th];
              return (
                <Menu.RadioItem
                  key={th}
                  value={th}
                  className={item}
                  onSelect={(e) => e.preventDefault()}
                >
                  <Icon className="h-4 w-4 text-white/60" />
                  {c.themes[th]}
                  <Menu.ItemIndicator className="ms-auto text-purple-300">
                    <Check className="h-4 w-4" />
                  </Menu.ItemIndicator>
                </Menu.RadioItem>
              );
            })}
          </Menu.RadioGroup>
          <Menu.Separator className="my-1.5 h-px bg-white/10" />
          <Menu.CheckboxItem
            className={item}
            checked={shortcuts}
            onCheckedChange={(on) => onShortcuts(on === true)}
            onSelect={(e) => e.preventDefault()}
          >
            {c.shortcuts}
            <span
              aria-hidden
              className={`ms-auto flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${shortcuts ? "bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.7)]" : "bg-white/15"}`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${shortcuts ? (dir === "rtl" ? "-translate-x-4" : "translate-x-4") : ""}`}
              />
            </span>
          </Menu.CheckboxItem>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
