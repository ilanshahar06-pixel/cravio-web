import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";
import { useI18n, type Lang } from "@/lib/i18n";
import { playSystemSound } from "@/lib/sound";
import { setJobsHost } from "@/lib/background-jobs";
import { fetchAccountPrefs } from "@/lib/account-prefs";
import { readCreditsError } from "@/lib/credit-plans";
import { openCreditPlans, requestForCreditsError } from "@/lib/credit-plans-store";
import { notifyBuildReady, notifyWorker, onNotificationOpen } from "@/lib/notifications";
import { uploadErrorText } from "@/lib/chat-uploads";
import { localized } from "@/lib/langs";

const COPY: Record<
  Lang,
  {
    built: string;
    builtBody: string;
    answered: string;
    answeredBody: string;
    open: string;
    failed: string;
  }
> = localized({
  he: {
    built: "✅ היצירה שלך מוכנה!",
    builtBody: "Cravio סיים את מה שביקשת",
    answered: "💬 קרביו ענה לך",
    answeredBody: "התשובה מחכה לך ביעוץ",
    open: "פתח",
    failed: "משהו השתבש",
  },
  en: {
    built: "✅ Your creation is ready!",
    builtBody: "Cravio finished what you asked for",
    answered: "💬 Cravio answered you",
    answeredBody: "Your answer is waiting in Advisory",
    open: "Open",
    failed: "Something went wrong",
  },
  ar: {
    built: "✅ إبداعك جاهز!",
    builtBody: "أنهى Cravio ما طلبته",
    answered: "💬 Cravio أجابك",
    answeredBody: "إجابتك بانتظارك في الاستشارة",
    open: "فتح",
    failed: "حدث خطأ ما",
  },
  ru: {
    built: "✅ Ваше творение готово!",
    builtBody: "Cravio закончил то, что вы просили",
    answered: "💬 Cravio ответил вам",
    answeredBody: "Ответ ждёт вас в консультации",
    open: "Открыть",
    failed: "Что-то пошло не так",
  },
  es: {
    built: "✅ ¡Tu creación está lista!",
    builtBody: "Cravio terminó lo que pediste",
    answered: "💬 Cravio te respondió",
    answeredBody: "Tu respuesta te espera en Asesoría",
    open: "Abrir",
    failed: "Algo salió mal",
  },
});

function notifyIfHidden(title: string, body: string) {
  try {
    if (
      document.hidden &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      const n = new Notification(title, { body });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    }
  } catch {
    // notifications unsupported
  }
}

/**
 * Reacts when background work ends (see lib/background-jobs): refreshes the data and,
 * when the person is on another screen, offers to take them to the result.
 */
export function BackgroundJobsHost() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { lang } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Read through refs so the host is registered once.
  const live = useRef({ pathname, lang, copy: COPY[lang] ?? COPY.en });
  live.current = { pathname, lang, copy: COPY[lang] ?? COPY.en };

  // A tap on a "ready" notification while the app is open moves this page to the project.
  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      void notifyWorker();
    }
    return onNotificationOpen((url) => {
      window.focus();
      void navigate({ to: url });
    });
  }, [navigate]);

  useEffect(() => {
    setJobsHost({
      buildDone(projectId, result) {
        const { pathname: here, copy, lang: now } = live.current;
        void qc.invalidateQueries({ queryKey: ["project", projectId] });
        void qc.invalidateQueries({ queryKey: ["projects"] });
        void qc.invalidateQueries({ queryKey: ["fixes"] });
        void qc.invalidateQueries({ queryKey: ["my-credits"] });
        if (!result.ok) {
          // Stopped for credits: offer the plans or the "credits ran out" choice instead of an error.
          const reason = readCreditsError(result.message);
          if (reason) openCreditPlans(requestForCreditsError(reason, projectId));
          else toast.error(uploadErrorText(result.message, now) ?? (result.message || copy.failed));
          return;
        }
        // "Background build completed" alerts can be turned off in settings.
        void fetchAccountPrefs()
          .catch(() => null)
          .then((prefs) => {
            if (prefs && !prefs.notifyBuilds) return;
            playSystemSound("success");
            const onPage = here === `/build/${projectId}`;
            toast.success(copy.built, {
              description: copy.builtBody,
              action: onPage
                ? undefined
                : {
                    label: copy.open,
                    onClick: () =>
                      void navigate({ to: "/build/$projectId", params: { projectId } }),
                  },
            });
            void notifyBuildReady(projectId, now);
          });
      },
      advisoryDone(where, result) {
        const { pathname: here, copy, lang: now } = live.current;
        if (where.kind === "project")
          void qc.invalidateQueries({ queryKey: ["project", where.projectId] });
        if (!result.ok) {
          toast.error(uploadErrorText(result.message, now) ?? (result.message || copy.failed));
          return;
        }
        const onPage =
          where.kind === "general" ? here === "/advisory" : here === `/build/${where.projectId}`;
        if (onPage) return;
        toast(copy.answered, {
          description: copy.answeredBody,
          action: {
            label: copy.open,
            onClick: () => {
              if (where.kind === "general") {
                void navigate({ to: "/advisory", search: { chat: where.conversationId } });
              } else {
                void navigate({ to: "/build/$projectId", params: { projectId: where.projectId } });
              }
            },
          },
        });
        notifyIfHidden(copy.answered, copy.answeredBody);
      },
    });
    return () => setJobsHost(null);
  }, [qc, navigate]);

  return null;
}
