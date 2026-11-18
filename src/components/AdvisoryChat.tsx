import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { advisoryChat } from "@/lib/projects.functions";
import { useI18n } from "@/lib/i18n";

type Msg = { role: "user" | "assistant"; content: string };

export function AdvisoryChat({ projectId, onClose, initialMessages }: { projectId: string; onClose: () => void; initialMessages?: Msg[] }) {
  const { t } = useI18n();
  const chatFn = useServerFn(advisoryChat);
  const [msgs, setMsgs] = useState<Msg[]>(
    initialMessages && initialMessages.length > 0
      ? initialMessages
      : [{ role: "assistant", content: t("שלום! אני כאן לייעץ 🎯 שאל אותי כל דבר על היצירה הזו — עיצוב, תכונות, השוואות.") }],
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    const v = input.trim();
    if (!v || loading) return;
    const next: Msg[] = [...msgs, { role: "user", content: v }];
    setMsgs(next); setInput(""); setLoading(true);
    try {
      const res = await chatFn({ data: { projectId, messages: next } });
      setMsgs([...next, { role: "assistant", content: res.reply }]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("שגיאה"));
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-y-0 left-0 z-50 flex w-full max-w-md flex-col border-l-2 border-foreground/80 bg-cream shadow-2xl">
      <div className="flex items-center justify-between border-b-2 border-foreground/80 bg-white p-4">
        <h3 className="flex items-center gap-2 text-lg font-display">{t("💬 צ'אט ייעוץ")} <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-white">{t("חינם ללא הגבלה")}</span></h3>
        <button onClick={onClose} className="rounded-full border-2 border-foreground/80 bg-cream px-3 py-1">✕</button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[85%] rounded-2xl border-2 border-foreground/80 px-4 py-2 text-sm shadow-[3px_3px_0_0_rgba(34,20,60,.9)] ${m.role === "user" ? "bg-purple text-white" : "bg-white"}`}>
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
          </div>
        ))}
        {loading && <div className="text-sm text-muted-foreground">{t("חושב…")}</div>}
      </div>
      <div className="border-t-2 border-foreground/80 bg-white p-3">
        <div className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={t("שאל אותי משהו…")}
            className="flex-1 rounded-xl border-2 border-foreground/70 bg-white px-3 py-2 outline-none focus:border-primary" />
          <button onClick={send} disabled={loading || !input.trim()} className="btn-toy bg-mint text-white">{t("שלח")}</button>
        </div>
      </div>
    </div>
  );
}
