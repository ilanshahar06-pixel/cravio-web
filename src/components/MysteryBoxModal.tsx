import { useEffect, useState } from "react";
import { useEscape } from "@/hooks/useEscape";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { TOOLS_COPY } from "@/lib/tools/copy";
import { mysteryStatus, openMysteryBox } from "@/lib/tools.functions";
import type { MysteryPrize } from "@/lib/tools/mystery";
import { playSystemSound } from "@/lib/sound";

const LATER_KEY = "cravio:mystery-later";

/** Welcome Mystery Box: shown once to new accounts; the prize is drawn and given on the server. */
export function MysteryBoxModal() {
  const { lang, dir } = useI18n();
  const c = TOOLS_COPY[lang];
  const qc = useQueryClient();
  const statusFn = useServerFn(mysteryStatus);
  const openFn = useServerFn(openMysteryBox);
  const [later, setLater] = useState(true);
  useEffect(() => {
    try {
      setLater(!!sessionStorage.getItem(LATER_KEY));
    } catch {
      setLater(false);
    }
  }, []);
  const status = useQuery({
    queryKey: ["mystery-status"],
    queryFn: () => statusFn(),
    staleTime: Infinity,
    retry: false,
  });
  const [prize, setPrize] = useState<MysteryPrize | null>(null);
  const open = useMutation({
    mutationFn: async () => {
      // A short shake before the reveal.
      const [r] = await Promise.all([openFn(), new Promise((res) => setTimeout(res, 1300))]);
      return r;
    },
    onSuccess: (r) => {
      setPrize(r.prize);
      playSystemSound("success");
      void qc.invalidateQueries({ queryKey: ["my-credits"] });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      void status.refetch();
    },
  });

  const done = () => {
    qc.setQueryData(["mystery-status"], { eligible: false });
    setPrize(null);
  };
  const snooze = () => {
    try {
      sessionStorage.setItem(LATER_KEY, "1");
    } catch {
      /* ignore */
    }
    setLater(true);
  };

  useEscape(!!prize || (!later && !!status.data?.eligible), () => (prize ? done() : void snooze()));
  if (!prize && (later || !status.data?.eligible)) return null;

  const note = prize?.credits
    ? c.mysteryCreditsNote
    : prize?.proDays
      ? c.mysteryProNote
      : prize?.discount
        ? c.mysteryCoupon
        : "";
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center scrim p-4 backdrop-blur-sm"
      dir={dir}
    >
      <div
        role="dialog"
        aria-label={c.mysteryTitle}
        className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-purple-400/50 bg-gradient-to-b from-[#1a0f33] to-[#0c0714] p-6 text-center text-white shadow-[0_0_70px_-10px_rgba(168,85,247,.8)]"
      >
        {!prize && (
          <button
            onClick={snooze}
            aria-label={c.mysteryLater}
            className="absolute end-3 top-3 rounded-full p-1.5 text-white/60 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        )}
        {prize && <Confetti />}
        <div
          className={`mx-auto grid h-28 w-28 place-items-center rounded-3xl bg-gradient-to-br from-purple-600 via-fuchsia-600 to-cyan-500 shadow-[0_0_50px_-6px_rgba(34,211,238,.8)] ${open.isPending ? "animate-[mystery-shake_.35s_ease-in-out_infinite]" : prize ? "scale-110 transition" : "animate-bounce"}`}
        >
          {prize ? (
            <span className="text-5xl">{prize.credits ? "💎" : prize.proDays ? "👑" : "🏷️"}</span>
          ) : (
            <Gift size={56} />
          )}
        </div>
        {prize ? (
          <>
            <h2 className="mt-5 font-display text-2xl">{c.mysteryPrizes[prize.id]}</h2>
            <p className="mt-2 text-sm text-white/70">{note}</p>
            <button
              onClick={done}
              className="mt-5 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 font-bold shadow-[0_0_24px_-6px_rgba(168,85,247,.9)]"
            >
              {c.mysteryAwesome}
            </button>
          </>
        ) : (
          <>
            <h2 className="mt-5 font-display text-2xl">{c.mysteryTitle}</h2>
            <p className="mt-2 text-sm text-white/70">{c.mysterySub}</p>
            <button
              onClick={() => open.mutate()}
              disabled={open.isPending}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 font-bold shadow-[0_0_24px_-6px_rgba(168,85,247,.9)] disabled:opacity-80"
            >
              {open.isPending ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> {c.mysteryOpening}
                </>
              ) : (
                c.mysteryOpen
              )}
            </button>
            <button onClick={snooze} className="mt-2 text-xs text-white/50 hover:text-white/80">
              {c.mysteryLater}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Confetti() {
  const bits = Array.from({ length: 36 }, (_, i) => i);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((i) => (
        <span
          key={i}
          className="absolute top-[-10%] h-2.5 w-1.5 rounded-sm motion-safe:animate-[mystery-fall_1.8s_ease-in_forwards]"
          style={{
            left: `${(i * 37) % 100}%`,
            background: ["#a855f7", "#22d3ee", "#f472b6", "#facc15"][i % 4],
            animationDelay: `${(i % 9) * 0.07}s`,
            transform: `rotate(${i * 23}deg)`,
          }}
        />
      ))}
    </div>
  );
}
