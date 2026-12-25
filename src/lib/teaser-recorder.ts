// The 10-second video teaser (Pro): records the preview area of the screen in the browser.
// Nothing is uploaded; the clip is downloaded or shared from the device.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const TEASER_SECONDS = 10;

/** The best recording format the browser supports: MP4 where possible (shares everywhere), else WebM. */
export function pickVideoMime(isSupported: (t: string) => boolean): string | null {
  for (const t of ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]) {
    try {
      if (isSupported(t)) return t;
    } catch {
      /* keep looking */
    }
  }
  return null;
}

export const videoExt = (mime: string) => (mime.startsWith("video/mp4") ? "mp4" : "webm");

/** "Neon Cyber Strike" → "neon-cyber-strike-teaser.mp4". */
export function teaserFileName(name: string, mime: string): string {
  const slug = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return `${slug || "cravio"}-teaser.${videoExt(mime)}`;
}

/** Screen recording needs getDisplayMedia and MediaRecorder (not on iPhone Safari). */
export function canRecordTeaser(env: { mediaDevices?: { getDisplayMedia?: unknown }; MediaRecorder?: unknown }): boolean {
  return typeof env.mediaDevices?.getDisplayMedia === "function" && typeof env.MediaRecorder === "function";
}

export type TeaserCopy = { title: string; sub: string; start: string; recording: string; again: string; download: string; share: string; unsupported: string; denied: string; hint: string };

export const TEASER_COPY: Record<Lang, TeaserCopy> = localized({
  he: { title: "טיזר וידאו של 10 שניות", sub: "מקליטים את התצוגה בזמן שאתם משחקים, ומקבלים קליפ לשיתוף ברשתות.", start: "התחל הקלטה", recording: "מקליט… {s}", again: "הקלט שוב", download: "הורד וידאו", share: "שתף", unsupported: "הדפדפן הזה לא תומך בהקלטת מסך. נסו ב-Chrome, Edge או Firefox במחשב.", denied: "ההקלטה בוטלה. בחרו את הכרטיסייה הזו כדי להקליט.", hint: "בחלון שייפתח בחרו בכרטיסייה הזו. ההקלטה נשארת במכשיר שלכם." },
  en: { title: "10-second video teaser", sub: "Record the preview while you play and get a clip ready for social.", start: "Start recording", recording: "Recording… {s}", again: "Record again", download: "Download video", share: "Share", unsupported: "This browser can't record the screen. Try Chrome, Edge or Firefox on a computer.", denied: "Recording was cancelled. Pick this tab to record it.", hint: "In the window that opens, choose this tab. The recording stays on your device." },
  ar: { title: "فيديو تشويقي مدته 10 ثوانٍ", sub: "سجّل المعاينة أثناء اللعب واحصل على مقطع جاهز للمشاركة.", start: "ابدأ التسجيل", recording: "جارٍ التسجيل… {s}", again: "سجّل مجددًا", download: "تنزيل الفيديو", share: "مشاركة", unsupported: "هذا المتصفح لا يدعم تسجيل الشاشة. جرّب Chrome أو Edge أو Firefox على الحاسوب.", denied: "أُلغي التسجيل. اختر هذا التبويب لتسجيله.", hint: "في النافذة التي تظهر اختر هذا التبويب. يبقى التسجيل على جهازك." },
  ru: { title: "Видео-тизер на 10 секунд", sub: "Запишите превью во время игры и получите клип для соцсетей.", start: "Начать запись", recording: "Запись… {s}", again: "Записать снова", download: "Скачать видео", share: "Поделиться", unsupported: "Этот браузер не умеет записывать экран. Попробуйте Chrome, Edge или Firefox на компьютере.", denied: "Запись отменена. Выберите эту вкладку, чтобы записать.", hint: "В открывшемся окне выберите эту вкладку. Запись остаётся на вашем устройстве." },
  es: { title: "Teaser en video de 10 segundos", sub: "Graba la vista previa mientras juegas y obtén un clip listo para redes.", start: "Empezar a grabar", recording: "Grabando… {s}", again: "Grabar de nuevo", download: "Descargar video", share: "Compartir", unsupported: "Este navegador no puede grabar la pantalla. Prueba Chrome, Edge o Firefox en un ordenador.", denied: "Se canceló la grabación. Elige esta pestaña para grabarla.", hint: "En la ventana que se abre, elige esta pestaña. La grabación se queda en tu dispositivo." },
});
