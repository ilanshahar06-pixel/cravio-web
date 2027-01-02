// Watching a video that was attached to a message, inside the full-screen viewer. The file is on
// the device it was sent from; elsewhere the still is shown, with a line that says why.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { findVideo } from "@/lib/video-store";

export const VIDEO_VIEW_COPY = localized({
  he: { watch: "צפייה בסרטון", loading: "טוען את הסרטון…", missing: "הסרטון המלא כבר לא שמור במכשיר הזה. סרטונים נשמרים רק במכשיר שממנו נשלחו." },
  en: { watch: "Watch video", loading: "Loading the video…", missing: "The full video isn't saved on this device. Videos are kept only on the device they were sent from." },
  ar: { watch: "مشاهدة الفيديو", loading: "جارٍ تحميل الفيديو…", missing: "الفيديو الكامل غير محفوظ على هذا الجهاز. تُحفظ الفيديوهات فقط على الجهاز الذي أُرسلت منه." },
  ru: { watch: "Смотреть видео", loading: "Загружаем видео…", missing: "Полного видео нет на этом устройстве. Видео хранятся только на том устройстве, с которого отправлены." },
  es: { watch: "Ver video", loading: "Cargando el video…", missing: "El video completo no está guardado en este dispositivo. Los videos se guardan solo en el dispositivo desde el que se enviaron." },
});

export function VideoView({ id, name, still, lang }: { id: string; name: string; still?: string; lang: Lang }) {
  const c = VIDEO_VIEW_COPY[lang];
  const [src, setSrc] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    void findVideo(id).then((file) => {
      if (!alive) return;
      if (!file) return setMissing(true);
      url = URL.createObjectURL(file);
      setSrc(url);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  if (missing)
    return (
      <div className="flex max-h-full min-h-0 max-w-full flex-col items-center gap-4">
        {still && <img src={still} alt={name} className="min-h-0 max-w-full shrink rounded-2xl object-contain" />}
        <p role="status" className="max-w-md shrink-0 text-center text-sm text-white/80">{c.missing}</p>
      </div>
    );
  if (!src)
    return (
      <span role="status" aria-label={c.loading}>
        <Loader2 className="h-8 w-8 animate-spin text-white/80" aria-hidden />
      </span>
    );
  return (
    <video
      src={src}
      poster={still}
      controls
      autoPlay
      playsInline
      aria-label={name}
      onError={() => setMissing(true)}
      className="max-h-full max-w-full rounded-2xl bg-black shadow-[0_0_60px_-10px_rgba(168,85,247,.5)]"
    />
  );
}
