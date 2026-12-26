import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MessageSquare, Send, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { MAX_COMMENT, SOCIAL_COPY, socialErrorCode } from "@/lib/arcade/social";
import { deleteGameComment, getGameSocial, postGameComment } from "@/lib/arcade/social.functions";

/** Comments and Top Scores for one Arcade game; a calm "coming soon" until the tables exist. */
export function ArcadeSocialPanel({ gameKey }: { gameKey: string }) {
  const { lang, locale, dir } = useI18n();
  const c = SOCIAL_COPY[lang] ?? SOCIAL_COPY.en;
  const qc = useQueryClient();
  const { data: viewerId } = useCreatorAccount();
  const getFn = useServerFn(getGameSocial);
  const postFn = useServerFn(postGameComment);
  const delFn = useServerFn(deleteGameComment);
  const [tab, setTab] = useState<"comments" | "scores">("comments");
  const [text, setText] = useState("");
  const key = ["arcade-social", gameKey];
  const social = useQuery({ queryKey: key, queryFn: () => getFn({ data: { game: gameKey } }), staleTime: 20_000, retry: false });
  const errorText = (e: unknown) => c.errors[socialErrorCode(e instanceof Error ? e.message : "")];
  const post = useMutation({
    mutationFn: () => postFn({ data: { game: gameKey, body: text } }),
    onSuccess: () => {
      setText("");
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(errorText(e)),
  });
  const ready = social.data?.ready;
  const tabBtn = (id: "comments" | "scores", label: string, Icon: typeof Trophy) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );

  return (
    <section dir={dir} aria-label={`${c.comments} · ${c.topScores}`} className="space-y-3 rounded-2xl border border-border p-3">
      <div role="tablist" className="flex gap-1 rounded-full border border-border bg-foreground/[0.03] p-0.5">
        {tabBtn("comments", c.comments, MessageSquare)}
        {tabBtn("scores", c.topScores, Trophy)}
      </div>
      {social.isPending ? (
        <div className="space-y-2" role="status" aria-label="…">
          {[0, 1].map((i) => <div key={i} className="h-10 animate-pulse rounded-xl bg-foreground/[0.06]" />)}
        </div>
      ) : !ready ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{c.soon}</p>
      ) : tab === "scores" ? (
        social.data!.scores.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">{c.noScores}</p>
        ) : (
          <ol className="space-y-1">
            {social.data!.scores.map((s, i) => (
              <li key={s.userId} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${s.userId === viewerId ? "bg-primary/10" : ""}`}>
                <span className="w-5 text-center font-black text-muted-foreground">{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</span>
                <span className="min-w-0 flex-1 truncate" dir="auto">{s.userId === viewerId ? c.you : s.name}</span>
                <span className="font-mono font-bold tabular-nums" dir="ltr">{s.score.toLocaleString(locale)}</span>
              </li>
            ))}
          </ol>
        )
      ) : (
        <>
          {viewerId ? (
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim() && !post.isPending) post.mutate();
              }}
            >
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, MAX_COMMENT))}
                rows={2}
                maxLength={MAX_COMMENT}
                aria-label={c.placeholder}
                placeholder={c.placeholder}
                dir="auto"
                className="min-w-0 flex-1 resize-none rounded-xl border border-border bg-foreground/[0.03] px-3 py-2 text-base text-foreground outline-none focus:border-primary/60 sm:text-sm"
              />
              <button type="submit" disabled={!text.trim() || post.isPending} aria-label={c.post} title={c.post} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50">
                {post.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}
              </button>
            </form>
          ) : (
            <Link to="/auth" className="block rounded-xl border border-dashed border-border py-2.5 text-center text-sm font-semibold text-primary">{c.signIn}</Link>
          )}
          {social.data!.comments.length === 0 ? (
            <p className="py-3 text-center text-sm text-muted-foreground">{c.empty}</p>
          ) : (
            <ul className="max-h-64 space-y-2 overflow-y-auto">
              {social.data!.comments.map((m) => (
                <li key={m.id} className="rounded-xl bg-foreground/[0.04] px-3 py-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="min-w-0 flex-1 truncate font-semibold text-foreground/85" dir="auto">{m.userId === viewerId ? c.you : m.name}</span>
                    <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleDateString(locale)}</time>
                    {m.userId === viewerId && (
                      <button type="button" onClick={() => del.mutate(m.id)} disabled={del.isPending} aria-label={c.remove} title={c.remove} className="grid h-6 w-6 place-items-center rounded-full hover:bg-foreground/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm" dir="auto">{m.body}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
