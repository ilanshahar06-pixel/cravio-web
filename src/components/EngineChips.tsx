import { ENGINE_IDS, ENGINE_LABELS, detectEngine, type EngineId } from "@/lib/engines";
import { useI18n } from "@/lib/i18n";

const GROUP_LABEL = {
  he: "סוג היצירה",
  en: "Creation type",
  ar: "نوع الإبداع",
  ru: "Тип творения",
  es: "Tipo de creación",
};

/**
 * The engine picker above the prompt: Auto, Apps & games, Music, Slides, 3D and Podcast.
 * In Auto mode the chip shows which engine the current text points to.
 */
export function EngineChips({
  value,
  onChange,
  prompt = "",
  className = "",
}: {
  value: EngineId;
  onChange: (engine: EngineId) => void;
  /** The text being typed, so Auto can show what it detected. */
  prompt?: string;
  className?: string;
}) {
  const { lang } = useI18n();
  const detected = value === "auto" && prompt.trim() ? detectEngine(prompt) : null;
  return (
    <div
      role="radiogroup"
      aria-label={GROUP_LABEL[lang]}
      className={`-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {ENGINE_IDS.map((id) => {
        const active = value === id;
        const label = ENGINE_LABELS[id];
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium backdrop-blur-xl transition duration-200 ${
              active
                ? "border-purple-500/50 bg-purple-500/20 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            <span aria-hidden>{label.emoji}</span>
            <span>{label[lang]}</span>
            {id === "auto" && detected && detected !== "apps" && (
              <span
                className="rounded-full bg-white/10 px-1.5 text-xs"
                title={ENGINE_LABELS[detected][lang]}
              >
                {ENGINE_LABELS[detected].emoji}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
