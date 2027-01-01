import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { Switch } from "@/components/ui/switch";

/** One frosted card inside a settings tab. */
export function Card({
  title,
  icon,
  hint,
  children,
  tone = "default",
}: {
  title: string;
  icon?: ReactNode;
  hint?: string;
  children: ReactNode;
  tone?: "default" | "danger";
}) {
  const border =
    tone === "danger" ? "border-red-500/30 bg-red-500/[0.06]" : "border-foreground/10 bg-foreground/[0.04]";
  return (
    <section className={`rounded-2xl border ${border} p-4 sm:p-5`}>
      <h3
        className={`flex items-center gap-2 text-sm font-semibold ${tone === "danger" ? "text-red-300" : "text-foreground"}`}
      >
        {icon}
        {title}
      </h3>
      {hint && <p className="mt-1 text-xs leading-relaxed text-foreground/55">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

/** A setting with an on/off switch. The switch stays left-to-right so on/off reads the same in every language. */
export function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
  disabled,
  badge,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
  badge?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className={`min-w-0 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
        <span className="flex flex-wrap items-center gap-2 text-sm text-foreground/90">
          {label}
          {badge && (
            <span className="rounded-full border border-primary/40 bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
              {badge}
            </span>
          )}
        </span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-foreground/50">{hint}</span>}
      </label>
      <Switch
        id={id}
        dir="ltr"
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        className="mt-0.5"
      />
    </div>
  );
}

/** A small group of mutually exclusive choices. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex w-full flex-wrap gap-1 rounded-full border border-foreground/10 bg-black/30 p-1"
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`min-w-0 flex-1 rounded-full px-3 py-1.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              on
                ? "bg-primary text-primary-foreground shadow-[0_0_18px_-4px_var(--primary)]"
                : "text-foreground/65 hover:bg-foreground/10 hover:text-foreground"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-foreground/10 bg-black/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/80 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/25";

export const ghostButton =
  "cravio-chip inline-flex items-center justify-center gap-2 rounded-full border border-foreground/15 bg-foreground/[0.06] px-4 py-2 text-sm text-foreground/85 transition hover:border-primary/50 hover:bg-foreground/10 hover:text-foreground disabled:pointer-events-none disabled:opacity-50";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-[0_0_22px_-6px_var(--primary)] transition hover:opacity-95 disabled:pointer-events-none disabled:opacity-50";

export const dangerButton =
  "inline-flex items-center justify-center gap-2 rounded-full border border-red-500/50 bg-red-500/15 px-4 py-2 text-sm font-semibold text-red-200 transition hover:bg-red-500/25 disabled:pointer-events-none disabled:opacity-50";

/** For guests, in place of account-only settings: a short note and a sign-in button (never an error). */
export function SignInPrompt({ text, cta }: { text: string; cta: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/[0.07] p-4">
      <p className="min-w-0 flex-1 text-sm text-foreground/75">{text}</p>
      <Link to="/auth" className="on-accent inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:brightness-110">
        <LogIn className="h-4 w-4" aria-hidden />
        {cta}
      </Link>
    </div>
  );
}
