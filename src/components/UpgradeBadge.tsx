import { Crown } from "lucide-react";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { useI18n } from "@/lib/i18n";
import { showProMark } from "@/lib/pro-gating";

/** Glowing "Upgrade to Pro" pill that opens the credit plans. */
export function UpgradeBadge({
  compact = false,
  className = "",
  onOpen,
  isPro,
}: {
  compact?: boolean;
  className?: string;
  onOpen?: () => void;
  /** Pro people never see an upgrade pill. */
  isPro?: boolean | null;
}) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  if (!showProMark(isPro)) return null;
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openCreditPlans({ mode: "plans" });
      }}
      title={c.upgradeHint}
      aria-label={c.upgrade}
      className={`upgrade-glow group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300/50 bg-gradient-to-r from-purple-600/80 via-fuchsia-600/70 to-cyan-500/70 px-3 py-1.5 text-xs font-bold text-white shadow-[0_0_18px_-2px_rgba(168,85,247,.8)] transition hover:scale-[1.04] hover:shadow-[0_0_26px_0_rgba(34,211,238,.7)] ${className}`}
    >
      <Crown className="h-3.5 w-3.5 text-amber-200 drop-shadow-[0_0_6px_rgba(252,211,77,.9)]" />
      <span className={compact ? "hidden sm:inline" : ""}>{c.upgrade}</span>
    </button>
  );
}
