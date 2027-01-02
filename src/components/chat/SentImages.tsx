// Pictures sent with a request, shown with the person's message: tap one to see it full size
// (tap again or pinch to zoom), or attach it to the prompt again with one tap.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, Play, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { CHAT_IMAGE_COPY, type ChatImage } from "@/lib/chat-images";
import { VIDEO_VIEW_COPY, VideoWindow } from "./VideoView";
import { haptic } from "@/lib/device-prefs";

export function SentImages({
  images,
  lang,
  onReuse,
}: {
  images: ChatImage[];
  lang: Lang;
  onReuse?: (img: ChatImage) => void;
}) {
  const c = CHAT_IMAGE_COPY[lang] ?? CHAT_IMAGE_COPY.en;
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  // Several pictures: a small icon on each, so they sit side by side even on a narrow phone.
  const several = images.length > 1;
  return (
    <>
      <div className="flex max-w-[88%] flex-wrap justify-end gap-2.5">
        {images.map((img, i) => (
          <figure
            key={`${img.name}-${i}`}
            className={`group/img ${several ? "relative" : "flex flex-col items-center gap-1.5"}`}
          >
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`${img.video ? VIDEO_VIEW_COPY[lang].watch : c.view}: ${img.name}`}
              title={img.video ? VIDEO_VIEW_COPY[lang].watch : c.view}
              className="relative block overflow-hidden rounded-2xl border border-white/10 bg-background/80 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl transition hover:border-purple-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/70"
            >
              <img
                src={img.dataUrl}
                alt={img.name}
                loading="lazy"
                decoding="async"
                className={`${several ? "h-20 w-20" : "h-24 w-24"} object-cover transition duration-300 group-hover/img:scale-105 sm:h-28 sm:w-28`}
              />
              {img.video && <PlayBadge />}
            </button>
            {onReuse && (
              <button
                type="button"
                onClick={() => {
                  haptic([10]);
                  onReuse(asPicture(img));
                }}
                aria-label={c.reuse}
                title={c.reuse}
                className={`${several ? "absolute -top-1.5 -end-1.5 grid h-8 w-8 place-items-center" : "flex h-7 items-center gap-1 whitespace-nowrap px-2"} rounded-full border border-purple-400/50 bg-[#140d24]/90 text-[11px] font-semibold text-purple-100 shadow-[0_0_14px_rgba(168,85,247,.55)] backdrop-blur-xl transition hover:bg-purple-500/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300`}
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden />
                {!several && <span>{c.attachAgain}</span>}
              </button>
            )}
          </figure>
        ))}
      </div>
      {open !== null && images[open] && (
        <ImageLightbox
          image={images[open]}
          lang={lang}
          onClose={() => setOpen(null)}
          {...(onReuse
            ? {
                onReuse: () => {
                  onReuse(asPicture(images[open]!));
                  setOpen(null);
                },
              }
            : {})}
        />
      )}
    </>
  );
}

/** Attached again, a video's still is just a picture: only the still goes with the message. */
const asPicture = ({ video: _video, ...img }: ChatImage): ChatImage => img;

/** The mark on a still that it plays. */
export function PlayBadge() {
  return (
    <span className="absolute inset-0 m-auto grid h-9 w-9 place-items-center rounded-full" style={{ background: "rgba(0,0,0,.6)", color: "#fff" }} aria-hidden>
      <Play className="h-4 w-4 fill-current" />
    </span>
  );
}

/** One sent picture, full screen; or a sent video, in its own window. */
export function ImageLightbox(props: { image: ChatImage; lang: Lang; onClose: () => void; onReuse?: () => void }) {
  const { image, ...rest } = props;
  if (image.video) return <VideoWindow id={image.video} name={image.name} {...(image.dataUrl ? { still: image.dataUrl } : {})} {...rest} />;
  return <PictureLightbox {...props} />;
}

/** Full-screen view of one picture: tap or the button zooms, Escape or ✕ closes. */
function PictureLightbox({
  image,
  lang,
  onClose,
  onReuse,
}: {
  image: ChatImage;
  lang: Lang;
  onClose: () => void;
  onReuse?: () => void;
}) {
  const c = CHAT_IMAGE_COPY[lang] ?? CHAT_IMAGE_COPY.en;
  const [zoom, setZoom] = useState(false);
  // Where to center after zooming in (0..1 of the picture), so the tapped spot stays in view.
  const focus = useRef({ x: 0.5, y: 0.5 });
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!zoom || !box) return;
    requestAnimationFrame(() => {
      box.scrollLeft = focus.current.x * box.scrollWidth - box.clientWidth / 2;
      box.scrollTop = focus.current.y * box.scrollHeight - box.clientHeight / 2;
    });
  }, [zoom]);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const body = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = body;
    };
  }, [onClose]);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.name}
      className="fixed inset-0 z-[90] flex flex-col bg-black/85 backdrop-blur-2xl animate-in fade-in-0"
      onClick={onClose}
    >
      <div
        className="flex shrink-0 items-center justify-between gap-2 p-3"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={c.close}
          title={c.close}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-background/80 text-white/80 backdrop-blur-2xl transition hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
        <span className="min-w-0 truncate text-sm text-white/60" dir="auto">
          {image.name}
        </span>
        <button
          type="button"
          onClick={() => {
            focus.current = { x: 0.5, y: 0.5 };
            setZoom((z) => !z);
          }}
          aria-pressed={zoom}
          aria-label={c.zoom}
          title={c.zoom}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-background/80 text-white/80 backdrop-blur-2xl transition hover:text-white"
        >
          {zoom ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
        </button>
      </div>
      <div
        ref={boxRef}
        className={`min-h-0 flex-1 overscroll-contain p-3 [touch-action:pinch-zoom_pan-x_pan-y] ${zoom ? "overflow-auto" : "flex items-center justify-center overflow-hidden"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={image.dataUrl}
          alt={image.name}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            focus.current = {
              x: (e.clientX - r.left) / r.width,
              y: (e.clientY - r.top) / r.height,
            };
            setZoom((z) => !z);
          }}
          className={`rounded-2xl shadow-[0_0_60px_-10px_rgba(168,85,247,.5)] ${zoom ? "block w-[240%] max-w-none cursor-zoom-out sm:w-[200%]" : "max-h-full max-w-full cursor-zoom-in object-contain"}`}
        />
      </div>
      {onReuse && (
        <div
          className="flex shrink-0 justify-center p-4"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onReuse}
            className="flex h-11 items-center gap-2 rounded-full border border-purple-400/50 bg-gradient-to-r from-purple-600/80 to-cyan-500/70 px-5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(168,85,247,.55)] transition hover:brightness-110"
          >
            <ImagePlus className="h-4 w-4" aria-hidden />
            {c.reuse}
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
