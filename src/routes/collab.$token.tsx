import { useEffect, useMemo, useRef, useState } from "react";
import { withStorage } from "@/lib/creation-storage";
import { useCreationStorage } from "@/hooks/useCreationStorage";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Radio, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { COLLAB_TOKEN_RE, MAX_SUGGESTION, collabCopy } from "@/lib/collab/collab";
import { acceptCollabInvite, getCollabProject } from "@/lib/collab/collab.functions";
import { fill } from "@/lib/teaser";
import { PresenceAvatars } from "@/components/collab/CollabWidgets";
import { useCollab } from "@/components/collab/useCollab";

const PENDING_COLLAB_KEY = "cravio_pending_collab";

export const Route = createFileRoute("/collab/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "Cravio · Live collaboration" }, { name: "robots", content: "noindex" }] }),
  component: CollabPage,
});

function CollabPage() {
  const { token } = Route.useParams();
  const { lang, dir } = useI18n();
  const cc = collabCopy(lang);
  const acceptFn = useServerFn(acceptCollabInvite);
  const session = useQuery({ queryKey: ["collab-session"], queryFn: async () => (await supabase.auth.getSession()).data.session?.user.id ?? null });
  const valid = COLLAB_TOKEN_RE.test(token);
  const accept = useQuery({
    queryKey: ["collab-accept", token],
    enabled: valid && !!session.data,
    retry: false,
    queryFn: () => acceptFn({ data: { token } }),
  });

  const shell = (body: React.ReactNode) => (
    <div dir={dir} className="grid min-h-dvh place-items-center bg-[#07040f] p-6 text-white">
      <div className="w-full max-w-sm rounded-3xl border border-purple-400/40 bg-[#0d0819]/85 p-7 text-center shadow-[0_0_50px_-10px_rgba(168,85,247,.7)] backdrop-blur-2xl">
        <Users className="mx-auto h-11 w-11 text-cyan-300 drop-shadow-[0_0_14px_rgba(34,211,238,.8)]" />
        <h1 className="mt-3 font-display text-2xl font-bold">{cc.title}</h1>
        {body}
      </div>
    </div>
  );

  if (!valid) return shell(<p className="mt-3 text-amber-300">{cc.invalid}</p>);
  if (session.isPending) return shell(<Loader2 className="mx-auto mt-5 animate-spin text-purple-300" />);
  if (!session.data)
    return shell(
      <>
        <p className="mt-2 text-sm text-white/65">{cc.sub}</p>
        <Link to="/auth" onClick={() => { try { localStorage.setItem(PENDING_COLLAB_KEY, token); } catch { /* private mode */ } }}
          className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 font-bold shadow-[0_0_24px_rgba(168,85,247,.6)]">
          {cc.signIn}
        </Link>
      </>,
    );
  if (accept.isPending) return shell(<p className="mt-4 inline-flex items-center gap-2 text-white/70"><Loader2 className="animate-spin" size={16} /> {cc.joining}</p>);
  if (accept.error || !accept.data) {
    const m = accept.error instanceof Error ? accept.error.message : "";
    return shell(<p className="mt-3 text-amber-300">{m === "NOT_READY" ? cc.notReady : cc.invalid}</p>);
  }
  return <CollabRoom projectId={accept.data.projectId} owner={accept.data.owner} />;
}

function CollabRoom({ projectId, owner }: { projectId: string; owner: boolean }) {
  const { lang, dir } = useI18n();
  const cc = collabCopy(lang);
  const projectFn = useServerFn(getCollabProject);
  const project = useQuery({ queryKey: ["collab-project", projectId], queryFn: () => projectFn({ data: { projectId } }) });
  const [building, setBuilding] = useState<string | null>(null);
  const [text, setText] = useState("");
  const { peers, send, me } = useCollab(projectId, {
    owner,
    onJoin: (p) => toast(fill(cc.joined, { name: p.name })),
    onMessage: (m) => {
      if (m.t === "building") setBuilding(m.prompt);
      if (m.t === "failed") setBuilding(null);
      if (m.t === "built") {
        setBuilding(null);
        void project.refetch().then(() => toast.success(cc.updated));
      }
    },
  });
  const suggest = useMutation({
    mutationFn: async (t: string) => {
      if (!me) throw new Error(cc.noAccess);
      send({ t: "suggest", id: crypto.randomUUID(), text: t, by: me.id, name: me.name });
    },
    onSuccess: () => { setText(""); toast.success(cc.sent); },
  });
  useEffect(() => {
    if (owner) window.location.replace(`/build/${projectId}`);
  }, [owner, projectId]);
  const err = project.error instanceof Error ? project.error.message : "";
  const frameRef = useRef<HTMLIFrameElement>(null);
  const pid = project.data?.id ?? null;
  const store = useCreationStorage(frameRef, pid ? `collab:${pid}` : null, project.data?.updatedAt);
  const doc = useMemo(() => withStorage(project.data?.code ?? "", `collab:${pid ?? "x"}`, store.seed), [project.data?.code, pid, store.seed]);

  return (
    <div dir={dir} className="flex h-dvh flex-col bg-[#07040f] text-white">
      <header className="flex items-center gap-2 border-b border-white/10 bg-[#0b0816]/85 px-3 py-2 backdrop-blur-xl" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <Link to="/" className="font-display text-lg font-black bg-gradient-to-r from-purple-400 to-cyan-300 bg-clip-text text-transparent">Cravio</Link>
        <span className="min-w-0 flex-1 truncate text-sm text-white/80">{project.data?.name}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-200"><Radio size={11} className="motion-safe:animate-pulse" /> {cc.live}</span>
        <PresenceAvatars peers={peers} ownerLabel={cc.owner} />
      </header>
      {building && (
        <div className="flex items-center gap-2 border-b border-purple-400/30 bg-purple-500/15 px-3 py-1.5 text-xs text-purple-100" aria-live="polite">
          <Loader2 size={13} className="shrink-0 animate-spin" />
          <span className="truncate">{fill(cc.building, { prompt: building })}</span>
        </div>
      )}
      <main className="relative min-h-0 flex-1 p-2">
        {project.isPending ? (
          <div className="grid h-full place-items-center"><Loader2 className="animate-spin text-purple-300" /></div>
        ) : err ? (
          <div className="grid h-full place-items-center text-amber-300">{err === "NOT_READY" ? cc.notReady : cc.noAccess}</div>
        ) : (
          <iframe ref={frameRef} title={project.data?.name ?? "preview"} srcDoc={doc} sandbox="allow-scripts allow-pointer-lock" className="h-full w-full rounded-2xl border border-white/10 bg-white" />
        )}
      </main>
      <form onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (t) suggest.mutate(t); }}
        className="flex gap-2 border-t border-white/10 bg-[#0b0816]/90 p-2.5" style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}>
        <input value={text} maxLength={MAX_SUGGESTION} onChange={(e) => setText(e.target.value)} placeholder={cc.suggestPlaceholder} aria-label={cc.suggestPlaceholder}
          className="min-w-0 flex-1 rounded-xl border border-purple-400/30 bg-black/40 px-3 py-2.5 text-base outline-hidden focus:border-purple-400 sm:text-sm" />
        <button disabled={!text.trim() || peers.every((p) => !p.owner)} title={peers.every((p) => !p.owner) ? cc.watching : cc.send}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-3.5 font-bold disabled:opacity-45">
          <Send size={15} /> <span className="max-sm:hidden">{cc.send}</span>
        </button>
      </form>
    </div>
  );
}
