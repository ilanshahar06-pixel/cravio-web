import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

export type MenuSelectOption<T extends string> = { value: T; label: React.ReactNode; disabled?: boolean };

/**
 * A select in the site's own menu style (like the ••• card menu), in place of the browser's native
 * <select>: a dark rounded panel with a soft purple border, a small gap under the button, at least
 * the button's width, aligned to the button's start edge (the right in Hebrew) and kept on screen.
 * The chosen option has a ✓ and a soft purple background. Arrows, Enter and Esc work; a click
 * outside closes it. Menus sit above every window (the highest sits at 120), so one opened inside a
 * window is never hidden behind it.
 */
export function MenuSelect<T extends string>({
  value,
  onChange,
  options,
  label,
  id,
  dir,
  disabled,
  className,
  contentClassName,
  placeholder,
  icon,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly MenuSelectOption<T>[];
  /** The accessible name (the visible label lives outside, or this is read alone). */
  label: string;
  id?: string;
  dir?: "rtl" | "ltr";
  disabled?: boolean;
  /** Extra classes for the trigger button (its size and look follow the page's fields). */
  className?: string;
  contentClassName?: string;
  placeholder?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const current = options.find((o) => o.value === value);
  const { dir: appDir } = useI18n();
  const d = dir ?? appDir;
  return (
    <DropdownMenuPrimitive.Root modal={false} dir={d}>
      <DropdownMenuPrimitive.Trigger
        id={id}
        disabled={disabled}
        aria-label={label}
        className={cn(
          "inline-flex h-10 min-w-0 items-center gap-2 rounded-xl border border-border bg-background/60 px-3 text-start text-sm text-foreground transition hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-60 data-[state=open]:border-primary/50",
          className,
        )}
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">{current?.label ?? placeholder ?? ""}</span>
        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 opacity-60 transition-transform duration-200 motion-reduce:transition-none [[data-state=open]>&]:rotate-180" />
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          // The panel's own text direction (the root sets the menu's keyboard and alignment direction).
          {...{ dir: d }}
          className={cn(
            "z-[130] max-h-[min(60vh,var(--radix-dropdown-menu-content-available-height))] min-w-[var(--radix-dropdown-menu-trigger-width)] max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-2xl border border-purple-400/25 bg-[#140d24]/95 p-1.5 text-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6),0_0_30px_-12px_rgba(168,85,247,0.45)] backdrop-blur-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 motion-reduce:animate-none",
            contentClassName,
          )}
        >
          <DropdownMenuPrimitive.RadioGroup value={value} onValueChange={(v) => onChange(v as T)}>
            {options.map((o) => (
              <DropdownMenuPrimitive.RadioItem
                key={o.value}
                value={o.value}
                disabled={o.disabled}
                className="relative flex cursor-pointer select-none items-center gap-2.5 rounded-xl py-2 pe-3 ps-3 text-sm text-white/85 outline-none transition data-[disabled]:pointer-events-none data-[highlighted]:bg-white/10 data-[highlighted]:text-white data-[state=checked]:bg-purple-500/20 data-[state=checked]:font-semibold data-[state=checked]:text-white data-[disabled]:opacity-50"
              >
                <span className="grid h-4 w-4 shrink-0 place-items-center">
                  <DropdownMenuPrimitive.ItemIndicator>
                    <Check className="h-4 w-4 text-purple-700 dark:text-purple-300" strokeWidth={2.75} />
                  </DropdownMenuPrimitive.ItemIndicator>
                </span>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
              </DropdownMenuPrimitive.RadioItem>
            ))}
          </DropdownMenuPrimitive.RadioGroup>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
