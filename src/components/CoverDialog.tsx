import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Link2, LoaderCircle, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { setProjectCover } from "@/lib/projects.functions";
import { useI18n, type Lang } from "@/lib/i18n";
import { toJpeg } from "@/components/settings/image";
import { storageMissing } from "@/components/settings/account";
import {
  COVER_BUCKET,
  COVER_GRADIENT_IDS,
  COVER_GRADIENTS,
  COVER_TYPES,
  coverFileProblem,
  isCoverUrl,
  ownCoverPath,
  parseCover,
  type CoverGradient,
} from "@/lib/covers";
import { localized } from "@/lib/langs";

type Copy = {
  title: string;
  body: string;
  upload: string;
  uploadHint: string;
  url: string;
  urlPlaceholder: string;
  useUrl: string;
  gradients: string;
  names: Record<CoverGradient, string>;
  remove: string;
  save: string;
  cancel: string;
  saved: string;
  removed: string;
  tooBig: string;
  badType: string;
  badUrl: string;
  notReady: string;
  failed: string;
  none: string;
};

const COPY: Record<Lang, Copy> = localized({
  he: {
    title: "🖼️ תמונת קאבר",
    body: "התמונה שתופיע מאחורי היצירה ברשימת היצירות שלך.",
    upload: "העלאת תמונה",
    uploadHint: "JPEG, PNG או WebP, עד 2MB",
    url: "קישור לתמונה",
    urlPlaceholder: "https://…",
    useUrl: "שימוש",
    gradients: "גרדיאנטים ניאון",
    names: { aurora: "זוהר", nebula: "ערפילית", ocean: "אוקיינוס", ember: "גחלת" },
    remove: "הסרת הקאבר",
    save: "שמירה",
    cancel: "ביטול",
    saved: "תמונת הקאבר עודכנה ✨",
    removed: "תמונת הקאבר הוסרה",
    tooBig: "הקובץ גדול מ-2MB. בחרו תמונה קטנה יותר.",
    badType: "אפשר להעלות רק JPEG, PNG או WebP",
    badUrl: "צריך קישור https לתמונה",
    notReady: "תמונות קאבר עוד לא הופעלו במסד הנתונים. הריצו את עדכון ה-SQL ונסו שוב.",
    failed: "לא הצלחתי לשמור את הקאבר, נסו שוב",
    none: "בלי קאבר",
  },
  en: {
    title: "🖼️ Cover image",
    body: "The picture shown behind this creation in your creations list.",
    upload: "Upload image",
    uploadHint: "JPEG, PNG or WebP, up to 2MB",
    url: "Image link",
    urlPlaceholder: "https://…",
    useUrl: "Use",
    gradients: "Neon gradients",
    names: { aurora: "Aurora", nebula: "Nebula", ocean: "Ocean", ember: "Ember" },
    remove: "Remove cover",
    save: "Save",
    cancel: "Cancel",
    saved: "Cover updated ✨",
    removed: "Cover removed",
    tooBig: "That file is over 2MB. Pick a smaller image.",
    badType: "Only JPEG, PNG or WebP images can be uploaded",
    badUrl: "Use an https link to an image",
    notReady: "Covers aren't enabled in the database yet. Run the SQL update and try again.",
    failed: "Couldn't save the cover, please try again",
    none: "No cover",
  },
  ar: {
    title: "🖼️ صورة الغلاف",
    body: "الصورة التي تظهر خلف هذا العمل في قائمة أعمالك.",
    upload: "رفع صورة",
    uploadHint: "JPEG أو PNG أو WebP، حتى 2MB",
    url: "رابط الصورة",
    urlPlaceholder: "https://…",
    useUrl: "استخدام",
    gradients: "تدرجات نيون",
    names: { aurora: "شفق", nebula: "سديم", ocean: "محيط", ember: "جمر" },
    remove: "إزالة الغلاف",
    save: "حفظ",
    cancel: "إلغاء",
    saved: "تم تحديث الغلاف ✨",
    removed: "تمت إزالة الغلاف",
    tooBig: "الملف أكبر من 2MB. اختر صورة أصغر.",
    badType: "يمكن رفع صور JPEG أو PNG أو WebP فقط",
    badUrl: "استخدم رابط https لصورة",
    notReady: "صور الغلاف غير مفعّلة في قاعدة البيانات بعد. شغّل تحديث SQL وحاول مجددًا.",
    failed: "تعذّر حفظ الغلاف، حاول مجددًا",
    none: "بدون غلاف",
  },
  ru: {
    title: "🖼️ Обложка",
    body: "Картинка, которая видна за этой работой в списке твоих работ.",
    upload: "Загрузить изображение",
    uploadHint: "JPEG, PNG или WebP, до 2 МБ",
    url: "Ссылка на изображение",
    urlPlaceholder: "https://…",
    useUrl: "Применить",
    gradients: "Неоновые градиенты",
    names: { aurora: "Аврора", nebula: "Туманность", ocean: "Океан", ember: "Угли" },
    remove: "Убрать обложку",
    save: "Сохранить",
    cancel: "Отмена",
    saved: "Обложка обновлена ✨",
    removed: "Обложка убрана",
    tooBig: "Файл больше 2 МБ. Выбери изображение поменьше.",
    badType: "Можно загрузить только JPEG, PNG или WebP",
    badUrl: "Нужна https-ссылка на изображение",
    notReady: "Обложки ещё не включены в базе данных. Выполни SQL-обновление и попробуй снова.",
    failed: "Не удалось сохранить обложку, попробуй ещё раз",
    none: "Без обложки",
  },
  es: {
    title: "🖼️ Imagen de portada",
    body: "La imagen que se ve detrás de esta creación en tu lista de creaciones.",
    upload: "Subir imagen",
    uploadHint: "JPEG, PNG o WebP, hasta 2MB",
    url: "Enlace de la imagen",
    urlPlaceholder: "https://…",
    useUrl: "Usar",
    gradients: "Degradados neón",
    names: { aurora: "Aurora", nebula: "Nebulosa", ocean: "Océano", ember: "Brasa" },
    remove: "Quitar portada",
    save: "Guardar",
    cancel: "Cancelar",
    saved: "Portada actualizada ✨",
    removed: "Portada quitada",
    tooBig: "El archivo supera 2MB. Elige una imagen más pequeña.",
    badType: "Solo se pueden subir imágenes JPEG, PNG o WebP",
    badUrl: "Usa un enlace https a una imagen",
    notReady:
      "Las portadas aún no están activadas en la base de datos. Ejecuta la actualización SQL e inténtalo de nuevo.",
    failed: "No se pudo guardar la portada, inténtalo de nuevo",
    none: "Sin portada",
  },
});

export const coverCopy = (lang: Lang) => COPY[lang] ?? COPY.en;

/** What the dialog will save: an uploaded file, a pasted link, a preset, or no cover. */
type Choice =
  | { kind: "file"; file: File; preview: string }
  | { kind: "url"; url: string }
  | { kind: "gradient"; id: CoverGradient }
  | { kind: "none" };

function initialChoice(current: string | null | undefined): Choice {
  const cover = parseCover(current);
  if (!cover) return { kind: "none" };
  return cover.kind === "gradient"
    ? { kind: "gradient", id: cover.id }
    : { kind: "url", url: cover.url };
}

/** The "Change cover" dialog of a creation card. */
export function CoverDialog({
  open,
  onOpenChange,
  projectId,
  current,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  current: string | null | undefined;
}) {
  const { lang, dir } = useI18n();
  const c = coverCopy(lang);
  const qc = useQueryClient();
  const saveFn = useServerFn(setProjectCover);
  const fileRef = useRef<HTMLInputElement>(null);
  const [choice, setChoice] = useState<Choice>(() => initialChoice(current));
  const [urlText, setUrlText] = useState("");
  const [broken, setBroken] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const start = initialChoice(current);
    setChoice(start);
    setUrlText(
      start.kind === "url" && !start.url.includes(`/object/public/${COVER_BUCKET}/`)
        ? start.url
        : "",
    );
    setBroken(false);
  }, [open, current]);

  // An object URL made for a picked file is released when the choice changes.
  useEffect(() => {
    if (choice.kind !== "file") return;
    return () => URL.revokeObjectURL(choice.preview);
  }, [choice]);

  function pickFile(file: File | undefined) {
    if (!file) return;
    const problem = coverFileProblem(file);
    if (problem) {
      toast.error(problem === "size" ? c.tooBig : c.badType);
      return;
    }
    setBroken(false);
    setChoice({ kind: "file", file, preview: URL.createObjectURL(file) });
  }

  function applyUrl() {
    const url = urlText.trim();
    if (!isCoverUrl(url)) {
      toast.error(c.badUrl);
      return;
    }
    setBroken(false);
    setChoice({ kind: "url", url });
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    let uploaded: string | null = null;
    try {
      const { data: auth } = await supabase.auth.getSession();
      const userId = auth.session?.user.id ?? "";
      let cover: string | null = null;
      if (choice.kind === "gradient") cover = `gradient:${choice.id}`;
      else if (choice.kind === "url") cover = choice.url;
      else if (choice.kind === "file") {
        // Re-encoded in the browser, so only plain pixels (no metadata) are uploaded.
        const blob = await toJpeg(choice.file, 1280, 720);
        const bucket = supabase.storage.from(COVER_BUCKET);
        const path = `${userId}/${projectId}-${Date.now()}.jpg`;
        const { error } = await bucket.upload(path, blob, {
          contentType: "image/jpeg",
          upsert: false,
          cacheControl: "31536000",
        });
        if (error) throw error;
        uploaded = path;
        cover = bucket.getPublicUrl(path).data.publicUrl;
      }
      await saveFn({ data: { projectId, cover } });
      // The old uploaded picture is no longer used.
      const old = ownCoverPath(current, userId);
      if (old && old !== uploaded)
        void supabase.storage
          .from(COVER_BUCKET)
          .remove([old])
          .catch(() => {});
      await qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success(cover ? c.saved : c.removed);
      onOpenChange(false);
    } catch (e) {
      if (uploaded)
        void supabase.storage
          .from(COVER_BUCKET)
          .remove([uploaded])
          .catch(() => {});
      const msg = e instanceof Error ? e.message : "";
      toast.error(msg.includes("COVER_NOT_READY") || storageMissing(e) ? c.notReady : c.failed);
    } finally {
      setBusy(false);
    }
  }

  const previewImage =
    choice.kind === "file" ? choice.preview : choice.kind === "url" ? choice.url : null;
  const previewBackground = choice.kind === "gradient" ? COVER_GRADIENTS[choice.id] : undefined;
  const changed =
    JSON.stringify(choice.kind === "file" ? { f: choice.preview } : choice) !==
    JSON.stringify(initialChoice(current));

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent
        dir={dir}
        className="max-h-[92dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-[#0e0919]/95 p-5 text-white shadow-[0_0_60px_-20px_rgba(168,85,247,0.6)] backdrop-blur-2xl sm:p-6"
      >
        <DialogTitle className="pe-8 text-lg font-semibold tracking-normal">{c.title}</DialogTitle>
        <DialogDescription className="-mt-2 text-sm text-white/55">{c.body}</DialogDescription>

        {/* Preview, shaped like the card's picture */}
        <div
          className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
          style={previewBackground ? { background: previewBackground } : undefined}
        >
          {previewImage && !broken && (
            <img
              src={previewImage}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBroken(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e0919]/85 via-[#0e0919]/20 to-transparent" />
          {(choice.kind === "none" || broken) && (
            <div className="absolute inset-0 grid place-items-center text-sm text-white/40">
              <span className="flex items-center gap-2">
                <ImagePlus className="h-5 w-5" />
                {broken ? c.badUrl : c.none}
              </span>
            </div>
          )}
        </div>

        {/* Upload */}
        <div>
          <input
            ref={fileRef}
            type="file"
            accept={COVER_TYPES.join(",")}
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-4 py-3 text-start transition hover:border-purple-400/50 hover:bg-purple-500/10"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-purple-500/20 text-purple-200">
              <Upload className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{c.upload}</span>
              <span className="block text-xs text-white/45">{c.uploadHint}</span>
            </span>
          </button>
        </div>

        {/* Link */}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyUrl();
          }}
        >
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{c.url}</span>
            <Link2 className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              dir="ltr"
              inputMode="url"
              value={urlText}
              onChange={(e) => setUrlText(e.target.value)}
              placeholder={c.urlPlaceholder}
              aria-label={c.url}
              className="w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pe-3 ps-9 text-base text-white outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/25 sm:text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={!urlText.trim()}
            className="rounded-xl border border-white/15 px-4 text-sm font-semibold text-white/85 transition hover:bg-white/10 disabled:opacity-40"
          >
            {c.useUrl}
          </button>
        </form>

        {/* Gradient presets */}
        <div>
          <p className="mb-2 text-xs font-semibold text-white/50">{c.gradients}</p>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={c.gradients}>
            {COVER_GRADIENT_IDS.map((id) => {
              const on = choice.kind === "gradient" && choice.id === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  title={c.names[id]}
                  onClick={() => {
                    setBroken(false);
                    setChoice({ kind: "gradient", id });
                  }}
                  className={`group relative aspect-[4/3] overflow-hidden rounded-xl border transition ${on ? "border-cyan-300 ring-2 ring-cyan-300/50" : "border-white/10 hover:border-white/30"}`}
                  style={{ background: COVER_GRADIENTS[id] }}
                >
                  <span className="absolute inset-x-0 bottom-0 bg-black/40 px-1 py-0.5 text-[10px] font-semibold text-white/85 backdrop-blur-sm">
                    {c.names[id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {current ? (
            <button
              type="button"
              onClick={() => setChoice({ kind: "none" })}
              disabled={choice.kind === "none"}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-red-300 transition hover:bg-red-500/15 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
              {c.remove}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={busy}
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
            >
              {c.cancel}
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={busy || !changed || broken}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-[0_0_24px_-6px_rgba(168,85,247,0.8)] transition hover:opacity-95 disabled:opacity-50"
            >
              {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {c.save}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
