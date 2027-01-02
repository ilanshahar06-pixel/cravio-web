/**
 * Work that keeps going while the person moves around Cravio: builds and advisory answers.
 * The state lives here, outside any screen, so leaving a screen doesn't stop or lose the work.
 * Screens read it with the hooks below; BackgroundJobsHost (in the root) reacts when work ends.
 */

import { useSyncExternalStore } from "react";
import { readLocalRules } from "@/lib/quick/rules";
import { readClientClock } from "@/lib/build-context";
import { advisoryChat, generalAdvisoryChat, generateCode } from "@/lib/projects.functions";
import { saveConversationsSync } from "@/lib/sync.functions";
import { forUpload } from "@/lib/chat-sync";
import type { EngineId } from "@/lib/engines";
import { supabase } from "@/integrations/supabase/client";
import { chatSavingOn, loadPersonal } from "@/lib/device-prefs";
import type { PersonalContext } from "@/lib/prefs-core";
import {
  loadConversations,
  messagesForRequest,
  readAdvisoryStream,
  saveConversations,
  sortConversations,
  splitStreamingTitle,
  type AdvisoryMsg,
} from "@/lib/advisory-chat";
import type { Lang } from "@/lib/langs";

type Listener = () => void;
const listeners = new Set<Listener>();
function emit() {
  for (const l of listeners) l();
}
function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** What the root does when work ends: refresh data, toasts, notifications. */
export type JobsHost = {
  buildDone(projectId: string, result: { ok: true } | { ok: false; message: string }): void;
  advisoryDone(
    where: { kind: "general"; conversationId: string } | { kind: "project"; projectId: string },
    result: { ok: true } | { ok: false; message: string },
  ): void;
};
let host: JobsHost | null = null;
export function setJobsHost(next: JobsHost | null) {
  host = next;
}

function errorMessage(e: unknown) {
  return e instanceof Error && e.message ? e.message : "";
}
function isAbort(e: unknown) {
  return (
    /aborted|AbortError/i.test(errorMessage(e)) || (e as { name?: string })?.name === "AbortError"
  );
}

/** The creation's rules kept on this device, sent along in case the database has none yet. */
function localRules(projectId: string): { rules?: string } {
  const rules = readLocalRules(typeof window === "undefined" ? null : window.localStorage, projectId);
  return rules ? { rules } : {};
}

/** The personal AI context the signed-in person saved on this device, if any. */
async function personalNow(): Promise<PersonalContext | undefined> {
  try {
    const { data } = await supabase.auth.getSession();
    const id = data.session?.user.id;
    if (!id) return undefined;
    const p = loadPersonal(id);
    return p.about || p.style || p.memories.length ? p : undefined;
  } catch {
    return undefined;
  }
}

// ---------- Builds ----------

export type BuildTier = "fast" | "smart" | "pro";
export type BuildVars = {
  prompt: string;
  attachments: { name: string; mime: string; dataUrl: string; path?: string; video?: string; parts?: { name: string; mime: string; dataUrl: string }[] }[];
  tier: BuildTier;
  autoFixErrors?: string;
  engine?: EngineId;
  /** The person's language, for creations that show their own text (such as a Cravio Beat player). */
  lang?: Lang;
  /** The fixed canvas a studio creation is designed for (video, slides, games...). */
  canvas?: { w: number; h: number } | null;
  /** Started from a plan the person approved (Plan first). Shown in the progress card; not sent. */
  planned?: boolean;
};
export type QueuedBuild = BuildVars & { id: string };
export type BuildJob = {
  running: BuildVars | null;
  /** When the running build started (ms since epoch), for progress displays. */
  startedAt: number | null;
  /** The running build's request has been prepared and sent to the server (a real progress event). */
  sent?: boolean;
  queue: QueuedBuild[];
  error: { message: string; vars: BuildVars } | null;
  /** Counts finished builds, so a screen can react to each one. */
  finished: number;
};

const builds = new Map<string, BuildJob>();
const buildAborts = new Map<string, AbortController>();
const EMPTY_BUILD: BuildJob = { running: null, startedAt: null, queue: [], error: null, finished: 0 };

function setBuild(projectId: string, change: (job: BuildJob) => BuildJob) {
  builds.set(projectId, change(builds.get(projectId) ?? EMPTY_BUILD));
  emit();
}

/** Is a build of this creation running in this browser? */
export function isBuildRunning(projectId: string): boolean {
  return !!builds.get(projectId)?.running;
}

export function useBuildJob(projectId: string): BuildJob {
  return useSyncExternalStore(
    subscribe,
    () => builds.get(projectId) ?? EMPTY_BUILD,
    () => EMPTY_BUILD,
  );
}

/** Small copies of the sent images for the chat; never blocks or fails the build. */
async function sentThumbs(files: BuildVars["attachments"]) {
  if (!files.some((f) => f.mime.startsWith("image/"))) return [];
  try {
    const { thumbsFor } = await import("./chat-thumbs");
    return await thumbsFor(files);
  } catch {
    return [];
  }
}

function runBuild(projectId: string, vars: BuildVars) {
  const controller = new AbortController();
  buildAborts.set(projectId, controller);
  setBuild(projectId, (j) => ({ ...j, running: vars, startedAt: Date.now(), sent: false, error: null }));
  const { planned: _planned, ...sendVars } = vars;
  Promise.all([personalNow(), sentThumbs(vars.attachments)])
    .then(([personal, thumbs]) => {
      if (buildAborts.get(projectId) === controller) setBuild(projectId, (j) => ({ ...j, sent: true }));
      return generateCode({
        data: {
          projectId,
          ...sendVars,
          ...(thumbs.length ? { attachmentThumbs: thumbs } : {}),
          ...(personal ? { personal } : {}),
          ...localRules(projectId),
          clock: readClientClock(),
        },
        signal: controller.signal,
      });
    })
    .then(() => {
      if (buildAborts.get(projectId) !== controller) return;
      buildAborts.delete(projectId);
      const next = builds.get(projectId)?.queue[0];
      setBuild(projectId, (j) => ({
        ...j,
        running: null,
        finished: j.finished + 1,
        queue: next ? j.queue.slice(1) : j.queue,
      }));
      host?.buildDone(projectId, { ok: true });
      if (next) {
        const { id: _id, ...nextVars } = next;
        runBuild(projectId, nextVars);
      }
    })
    .catch((e: unknown) => {
      if (buildAborts.get(projectId) !== controller) return;
      buildAborts.delete(projectId);
      if (isAbort(e)) {
        setBuild(projectId, (j) => ({ ...j, running: null }));
        return;
      }
      const message = errorMessage(e);
      setBuild(projectId, (j) => ({ ...j, running: null, error: { message, vars } }));
      host?.buildDone(projectId, { ok: false, message });
    });
}

/** Starts a build, or queues it behind the one that is running. */
export function startBuild(projectId: string, vars: BuildVars): "started" | "queued" {
  if (builds.get(projectId)?.running) {
    setBuild(projectId, (j) => ({
      ...j,
      queue: [...j.queue, { ...vars, id: crypto.randomUUID() }],
    }));
    return "queued";
  }
  runBuild(projectId, vars);
  return "started";
}

export function stopBuild(projectId: string, clearQueue = false) {
  buildAborts.get(projectId)?.abort();
  buildAborts.delete(projectId);
  setBuild(projectId, (j) => ({ ...j, running: null, queue: clearQueue ? [] : j.queue }));
}

export function retryBuild(projectId: string) {
  const failed = builds.get(projectId)?.error?.vars;
  if (failed) runBuild(projectId, failed);
}

export function clearBuildError(projectId: string) {
  setBuild(projectId, (j) => ({ ...j, error: null }));
}

export function removeQueuedBuild(projectId: string, id: string) {
  setBuild(projectId, (j) => ({ ...j, queue: j.queue.filter((q) => q.id !== id) }));
}

// ---------- Advisory answers ----------

export type AdvisoryJob = {
  history: AdvisoryMsg[];
  /** The answer so far, while it is being written. */
  reply: string;
  title?: string;
  status: "running" | "error";
  error?: string;
};

const advisoryJobs = new Map<string, AdvisoryJob>();
const generalKey = (conversationId: string) => `general:${conversationId}`;
const projectKey = (projectId: string) => `project:${projectId}`;

type FinishListener = (key: string, messages: AdvisoryMsg[], title?: string) => void;
const finishListeners = new Set<FinishListener>();

/** Called when an answer is complete, with the whole conversation including it. */
export function onAdvisoryFinished(listener: FinishListener) {
  finishListeners.add(listener);
  return () => {
    finishListeners.delete(listener);
  };
}

function useAdvisoryJob(key: string | null): AdvisoryJob | undefined {
  return useSyncExternalStore(
    subscribe,
    () => (key ? advisoryJobs.get(key) : undefined),
    () => undefined,
  );
}
export const useGeneralAdvisoryJob = (conversationId: string | null) =>
  useAdvisoryJob(conversationId ? generalKey(conversationId) : null);
export const useProjectAdvisoryJob = (projectId: string) => useAdvisoryJob(projectKey(projectId));
export const generalAdvisoryKey = generalKey;
export const projectAdvisoryKey = projectKey;

async function runAdvisory(
  key: string,
  history: AdvisoryMsg[],
  wantTitle: boolean,
  call: () => Promise<{ stream: ReadableStream<string> }>,
): Promise<{ reply: string; title?: string; ms: number } | null> {
  advisoryJobs.set(key, { history, reply: "", status: "running" });
  emit();
  // How long the answer took, shown in the message's Details.
  const start = performance.now();
  try {
    const res = await call();
    let latest: { title?: string; reply: string } = { reply: "" };
    await readAdvisoryStream(res.stream, (text) => {
      latest = splitStreamingTitle(text, wantTitle);
      advisoryJobs.set(key, {
        history,
        reply: latest.reply,
        title: latest.title,
        status: "running",
      });
      emit();
    });
    // The caller saves the answer, then clears the job (see finishAdvisory), so nothing flickers.
    return { ...latest, ms: Math.round(performance.now() - start) };
  } catch (e) {
    advisoryJobs.set(key, { history, reply: "", status: "error", error: errorMessage(e) });
    emit();
    return null;
  }
}

/**
 * Asks the general advisor. The answer is saved into the person's saved chats when it is complete,
 * whether or not the Advisory page is still open.
 */
export function startGeneralAdvisory(opts: {
  userId: string;
  conversationId: string;
  history: AdvisoryMsg[];
  wantTitle: boolean;
  /** Search the web for fresh facts and end the answer with clickable sources. */
  webSearch?: boolean;
  lang?: Lang;
}) {
  const { userId, conversationId, history, wantTitle, webSearch, lang } = opts;
  const key = generalKey(conversationId);
  if (advisoryJobs.get(key)?.status === "running") return;
  void runAdvisory(key, history, wantTitle, () =>
    personalNow().then((personal) =>
      generalAdvisoryChat({
        data: { messages: messagesForRequest(history), wantTitle, ...(personal ? { personal } : {}), ...(webSearch ? { webSearch: true, lang } : {}) },
      }),
    ),
  ).then((result) => {
    if (!result) {
      host?.advisoryDone(
        { kind: "general", conversationId },
        { ok: false, message: advisoryJobs.get(key)?.error ?? "" },
      );
      return;
    }
    const messages: AdvisoryMsg[] = result.reply
      ? [...history, { role: "assistant", content: result.reply, meta: { ms: result.ms, credits: 0 } }]
      : history;
    // Save into this device's saved chats, in case the Advisory page is closed
    // (unless the person turned chat saving off).
    if (chatSavingOn()) {
      try {
        const storage = window.localStorage;
        const list = loadConversations(userId, storage);
        const updated = list.map((c) =>
          c.id === conversationId
            ? { ...c, title: result.title || c.title, messages, updatedAt: Date.now() }
            : c,
        );
        saveConversations(userId, sortConversations(updated), storage);
        // Also to the account, so the answer shows on the person's other devices.
        const done = updated.find((c) => c.id === conversationId);
        if (done) void saveConversationsSync({ data: { upsert: [forUpload(done)], remove: [] } }).catch(() => null);
      } catch {
        // Storage blocked: the open page still shows the answer.
      }
    }
    for (const l of finishListeners) l(key, messages, result.title);
    finishAdvisory(key);
    host?.advisoryDone({ kind: "general", conversationId }, { ok: true });
  });
}

/** Asks the builder's advisor about a creation; the server saves the chat with the project. */
export function startProjectAdvisory(projectId: string, history: AdvisoryMsg[]) {
  const key = projectKey(projectId);
  if (advisoryJobs.get(key)?.status === "running") return;
  void runAdvisory(key, history, false, () =>
    personalNow().then((personal) =>
      advisoryChat({ data: { projectId, messages: messagesForRequest(history), ...(personal ? { personal } : {}), ...localRules(projectId) } }),
    ),
  ).then((result) => {
    if (!result) {
      host?.advisoryDone(
        { kind: "project", projectId },
        { ok: false, message: advisoryJobs.get(key)?.error ?? "" },
      );
      return;
    }
    const messages: AdvisoryMsg[] = [
      ...history,
      { role: "assistant", content: result.reply, meta: { ms: result.ms, credits: 0 } },
    ];
    for (const l of finishListeners) l(key, messages);
    finishAdvisory(key);
    host?.advisoryDone({ kind: "project", projectId }, { ok: true });
  });
}

/** Forgets a failed answer (before trying again, or when the chat is deleted). */
export function clearAdvisoryError(key: string) {
  if (advisoryJobs.get(key)?.status === "error") {
    advisoryJobs.delete(key);
    emit();
  }
}

function finishAdvisory(key: string) {
  advisoryJobs.delete(key);
  emit();
}
