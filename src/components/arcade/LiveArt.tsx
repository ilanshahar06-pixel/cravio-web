// The real look of a creation that has no saved picture: the creation itself, small and still (no
// clicks, focus, sound or scrolling), or the real screenshot of the game it was remixed from. It
// runs only while its card is on screen, so a long page never runs many at once.
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCardPreview } from "@/lib/projects.functions";
import { cardPreviewDoc, liveView } from "@/lib/card-preview";

/** The running creation (or its screenshot), filling its box. `onNear` says when it is on screen. */
export function LiveFrame({ name, code, shot, onNear, className = "" }: {
  name: string;
  code?: string | null;
  shot?: string | null;
  onNear?: (near: boolean) => void;
  className?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  // The frame has the card's own shape, so nothing of the creation is cut off at the sides.
  const [view, setView] = useState(() => liveView(0, 0));
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const tell = useRef(onNear);
  tell.current = onNear;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setView(liveView(e!.contentRect.width, e!.contentRect.height)));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      setNear(e!.isIntersecting);
      if (!e!.isIntersecting) setReady(false);
      tell.current?.(e!.isIntersecting);
    }, { rootMargin: "80px" });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <span ref={box} inert aria-hidden className={`pointer-events-none absolute inset-0 block overflow-hidden ${className}`}>
      {shot && !broken ? (
        <img src={shot} alt="" decoding="async" draggable={false} onError={() => setBroken(true)} className="h-full w-full object-cover object-center" />
      ) : code && near ? (
        <iframe
          title={name}
          srcDoc={cardPreviewDoc(code)}
          sandbox="allow-scripts"
          scrolling="no"
          tabIndex={-1}
          onLoad={() => setReady(true)}
          className={`absolute left-1/2 top-1/2 border-0 bg-[#0e0919] transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
          // A few pixels over, so rounding never leaves a thin line at the edge.
          style={{ width: view.width + 8, height: view.height + 8, maxWidth: "none", transform: `translate(-50%, -50%) scale(${view.scale})` }}
        />
      ) : null}
    </span>
  );
}

/** A published creation by its public address. */
export function LiveArt({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const [near, setNear] = useState(false);
  const fn = useServerFn(getCardPreview);
  const { data } = useQuery({
    queryKey: ["card-preview", slug],
    queryFn: () => fn({ data: { slug } }),
    enabled: near,
    staleTime: 10 * 60_000,
    retry: false,
  });
  return <LiveFrame name={name} code={data?.code} shot={data?.shot} onNear={setNear} className={className} />;
}
