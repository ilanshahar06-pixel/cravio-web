// The multi-screen canvas: every screen of the creation as a live card on an infinite grid, with
// glowing wires for the links between them. "Select element" lets the creator drag from a button
// to another screen; the link is then written into the code on the server.
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Crosshair, Maximize, Minus, Plus, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { canvasCopy } from "@/lib/canvas/copy";
import {
  annotateClickables,
  autoLayout,
  clampZoom,
  scanScreens,
  wirePath,
  zoomAt,
  type Screen,
} from "@/lib/canvas/screens";
import {
  MAX_STATE_KEYS,
  SELECT_HOOK,
  readAnchor,
  readDrag,
  readStateChange,
  showScreenHook,
  stateHook,
} from "@/lib/canvas/hooks";
import { connectScreens } from "@/lib/canvas/canvas.functions";

export const CARD_W = 375;
export const CARD_H = 740;
const HEAD = 40;

type View = { x: number; y: number; z: number };
type Pos = Record<string, { x: number; y: number }>;
type Pending = {
  from: string;
  anchor: number;
  label: string;
  ax: number;
  ay: number;
  mx: number;
  my: number;
};

const posKey = (pid: string) => `cravio:canvas:${pid}`;
function readPos(pid: string): Pos {
  try {
    const v = JSON.parse(localStorage.getItem(posKey(pid)) ?? "{}");
    return v && typeof v === "object" ? (v as Pos) : {};
  } catch {
    return {};
  }
}

export function MultiScreenCanvas({
  lang,
  dir,
  projectId,
  code,
  version,
  height,
  onSeed,
  onLinked,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  projectId: string;
  code: string;
  /** Changes whenever the saved code changes, to reload the cards. */
  version: string;
  height: string;
  onSeed: (text: string, submit: boolean) => void;
  onLinked: () => void;
}) {
  const c = canvasCopy(lang);
  const map = useMemo(() => scanScreens(code), [code]);
  const screens: Screen[] = map.screens.length ? map.screens : [{ id: "__all", label: "App" }];
  const multi = map.screens.length > 0;
  const annotated = useMemo(() => annotateClickables(code), [code]);

  const boxRef = useRef<HTMLDivElement>(null);
  const frames = useRef<Map<string, HTMLIFrameElement>>(new Map());
  const shared = useRef<Record<string, string>>({});
  const [view, setView] = useState<View>({ x: 40, y: 40, z: 0.5 });
  const [saved, setSaved] = useState<Pos>({});
  const [selecting, setSelecting] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [moving, setMoving] = useState(false);
  const [space, setSpace] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [newText, setNewText] = useState("");
  const [busy, setBusy] = useState(false);
  const connectFn = useServerFn(connectScreens);

  useEffect(() => setSaved(readPos(projectId)), [projectId]);

  const auto = useMemo(() => autoLayout(screens.length, CARD_W, CARD_H + HEAD), [screens.length]);
  const pos = useMemo(() => {
    const out: Pos = {};
    screens.forEach((s, i) => (out[s.id] = saved[s.id] ?? auto[i]));
    return out;
  }, [screens, saved, auto]);
  const posRef = useRef(pos);
  posRef.current = pos;

  // The page each card shows. The shared state snapshot is read once per load of the code.
  const docs = useMemo(() => {
    const all = map.screens.map((s) => s.id);
    const snap = { ...shared.current };
    const out: Record<string, string> = {};
    for (const s of screens) {
      out[s.id] =
        stateHook(snap) +
        (multi ? showScreenHook(s.id, all, map.marked) : "") +
        SELECT_HOOK +
        annotated;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [annotated, version]);

  function fit() {
    const box = boxRef.current;
    if (!box) return;
    const ps = Object.values(posRef.current);
    if (!ps.length) return;
    const minX = Math.min(...ps.map((p) => p.x));
    const minY = Math.min(...ps.map((p) => p.y));
    const maxX = Math.max(...ps.map((p) => p.x + CARD_W));
    const maxY = Math.max(...ps.map((p) => p.y + CARD_H + HEAD));
    const pad = 60;
    const z = clampZoom(
      Math.min(
        (box.clientWidth - pad * 2) / (maxX - minX),
        (box.clientHeight - pad * 2) / (maxY - minY),
      ),
    );
    setView({
      z,
      x: (box.clientWidth - (maxX - minX) * z) / 2 - minX * z,
      y: (box.clientHeight - (maxY - minY) * z) / 2 - minY * z,
    });
  }
  // Fit once the cards are known.
  useEffect(() => {
    const t = setTimeout(fit, 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screens.length, projectId]);

  // Tell the cards whether select mode is on (also after they reload).
  useEffect(() => {
    frames.current.forEach((f) => f.contentWindow?.postMessage({ __cvSelect: selecting }, "*"));
    if (!selecting) setPending(null);
  }, [selecting]);

  const toWorld = (clientX: number, clientY: number) => {
    const r = boxRef.current!.getBoundingClientRect();
    return { x: (clientX - r.left - view.x) / view.z, y: (clientY - r.top - view.y) / view.z };
  };
  const viewRef = useRef(view);
  viewRef.current = view;

  function cardAt(wx: number, wy: number): string | null {
    for (const [id, p] of Object.entries(posRef.current)) {
      if (wx >= p.x && wx <= p.x + CARD_W && wy >= p.y && wy <= p.y + CARD_H + HEAD) return id;
    }
    return null;
  }

  async function connect(from: Pending, to: string) {
    if (to === from.from || to === "__all") {
      toast(c.sameScreen);
      return;
    }
    setPending(null);
    setBusy(true);
    try {
      const r = await connectFn({ data: { id: projectId, anchor: from.anchor, target: to } });
      const label = screens.find((s) => s.id === to)?.label ?? to;
      toast.success(c.linked(from.label || "⬚", label));
      if (r.saved) onLinked();
      setSelecting(false);
    } catch {
      toast.error(c.linkFailed);
    } finally {
      setBusy(false);
    }
  }
  const connectRef = useRef(connect);
  connectRef.current = connect;
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  // Messages from the cards: shared state, anchors and drags.
  useEffect(() => {
    function onMsg(e: MessageEvent) {
      let from: string | null = null;
      frames.current.forEach((f, id) => {
        if (f.contentWindow === e.source) from = id;
      });
      if (!from) return;
      const cardId: string = from;
      const st = readStateChange(e.data);
      if (st) {
        if (st.v === null) delete shared.current[st.k];
        else if (st.k in shared.current || Object.keys(shared.current).length < MAX_STATE_KEYS)
          shared.current[st.k] = st.v;
        frames.current.forEach((f, id) => {
          if (id !== cardId) f.contentWindow?.postMessage({ __cvStateSet: st }, "*");
        });
        return;
      }
      const p = posRef.current[cardId];
      if (!p) return;
      const a = readAnchor(e.data);
      if (a && cardId !== "__all") {
        const ax = p.x + a.x;
        const ay = p.y + HEAD + a.y;
        setPending({ from: cardId, anchor: a.i, label: a.label, ax, ay, mx: ax, my: ay });
        return;
      }
      const d = readDrag(e.data);
      if (d && pendingRef.current) {
        const wx = p.x + d.x;
        const wy = p.y + HEAD + d.y;
        if (!d.up) {
          setPending((cur) => (cur ? { ...cur, mx: wx, my: wy } : cur));
          return;
        }
        const target = cardAt(wx, wy);
        if (target && target !== cardId) void connectRef.current(pendingRef.current, target);
      }
    }
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, []);

  // Wheel zoom around the pointer; pinch on touch screens.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const r = box!.getBoundingClientRect();
      const v = viewRef.current;
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        setView(
          zoomAt(v, e.clientX - r.left, e.clientY - r.top, v.z * Math.exp(-e.deltaY * 0.0015)),
        );
      } else {
        setView({ ...v, x: v.x - e.deltaX });
      }
    }
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, []);

  // Space held: drag anywhere pans. Esc cancels a link in progress.
  useEffect(() => {
    const typing = (t: EventTarget | null) =>
      t instanceof HTMLElement &&
      (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    function down(e: KeyboardEvent) {
      if (e.code === "Space" && !typing(e.target)) {
        setSpace(true);
        e.preventDefault();
      }
      if (e.key === "Escape") {
        setPending(null);
        setSelecting(false);
      }
    }
    function up(e: KeyboardEvent) {
      if (e.code === "Space") setSpace(false);
    }
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  }, []);

  // Panning (background drag, middle button or space+drag) and pinch zoom.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    pinch?: number;
    z?: number;
  } | null>(null);
  function onDown(e: ReactPointerEvent<HTMLDivElement>) {
    const bg = e.target === e.currentTarget || (e.target as HTMLElement).dataset.cvBg === "1";
    if (!(bg || space || e.button === 1)) return;
    if (e.button === 1) e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...pointers.current.values()];
    if (ps.length === 2) {
      drag.current = {
        x: 0,
        y: 0,
        vx: view.x,
        vy: view.y,
        pinch: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y),
        z: view.z,
      };
    } else {
      drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    }
    setMoving(true);
  }
  function onMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (pending && selecting) {
      const w = toWorld(e.clientX, e.clientY);
      setPending({ ...pending, mx: w.x, my: w.y });
    }
    if (!drag.current || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...pointers.current.values()];
    const d = drag.current;
    if (ps.length === 2 && d.pinch && d.z) {
      const r = boxRef.current!.getBoundingClientRect();
      const dist = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      const cx = (ps[0].x + ps[1].x) / 2 - r.left;
      const cy = (ps[0].y + ps[1].y) / 2 - r.top;
      setView(zoomAt(view, cx, cy, d.z * (dist / d.pinch)));
      return;
    }
    setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }));
  }
  function onUp(e: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      drag.current = null;
      setMoving(false);
    }
  }

  // Moving a card by its header.
  function onCardDown(id: string, e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || space) return;
    e.stopPropagation();
    const start = { x: e.clientX, y: e.clientY, p: pos[id] };
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    setMoving(true);
    const move = (ev: PointerEvent) => {
      const z = viewRef.current.z;
      setSaved((s) => ({
        ...s,
        [id]: {
          x: start.p.x + (ev.clientX - start.x) / z,
          y: start.p.y + (ev.clientY - start.y) / z,
        },
      }));
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      setMoving(false);
      setSaved((s) => {
        try {
          localStorage.setItem(posKey(projectId), JSON.stringify(s));
        } catch {
          /* private mode */
        }
        return s;
      });
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  // Wires go from the side of one card to the facing side of the other.
  // Links between the same two screens are spread apart, each direction on its own side.
  const perPair = new Map<string, number>();
  const wires = map.links
    .map((l, i) => {
      const a = pos[l.from];
      const b = pos[l.to];
      if (!a || !b) return null;
      const pair = [l.from, l.to].sort().join(">");
      const n = perPair.get(pair) ?? 0;
      perPair.set(pair, n + 1);
      const off = (l.from < l.to ? -1 : 1) * (70 + Math.floor(n / 2) * 56);
      const right = b.x >= a.x;
      const s = { x: right ? a.x + CARD_W : a.x, y: a.y + HEAD + CARD_H / 2 + off };
      const t = { x: right ? b.x : b.x + CARD_W, y: b.y + HEAD + CARD_H / 2 + off };
      return {
        key: `${l.from}-${l.to}-${l.anchor ?? i}`,
        d: wirePath(s, t),
        label: l.label,
        mid: { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2 },
      };
    })
    .filter((w): w is NonNullable<typeof w> => !!w);

  const blockFrames = moving || space || (pending !== null && selecting);
  const gridSize = 32 * view.z;

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-border neon"
      style={{ height }}
      dir="ltr"
    >
      <div
        ref={boxRef}
        data-cv-bg="1"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onAuxClick={(e) => e.preventDefault()}
        className={`absolute inset-0 touch-none select-none ${space || moving ? "cursor-grabbing" : "cursor-grab"}`}
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(168,85,247,.12), transparent 60%), #07050f",
          backgroundImage: `radial-gradient(circle at 50% 0%, rgba(168,85,247,.12), transparent 60%), radial-gradient(rgba(148,163,184,.22) 1px, transparent 1.2px)`,
          backgroundSize: `100% 100%, ${gridSize}px ${gridSize}px`,
          backgroundPosition: `0 0, ${view.x}px ${view.y}px`,
        }}
      >
        <div
          data-cv-bg="1"
          className="absolute left-0 top-0 origin-top-left"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}
        >
          {screens.map((s) => {
            const p = pos[s.id];
            if (!p) return null;
            const target = pending && pending.from !== s.id;
            return (
              <div
                key={s.id}
                className={`absolute rounded-[28px] border bg-[#0d0a1a] shadow-[0_20px_60px_rgba(0,0,0,.55)] transition-shadow ${target ? "border-cyan-300/80 shadow-[0_0_34px_rgba(34,211,238,.55)]" : "border-purple-400/40"}`}
                style={{ left: p.x, top: p.y, width: CARD_W, height: CARD_H + HEAD }}
                onClick={() => {
                  if (pending && selecting && s.id !== pending.from) void connect(pending, s.id);
                }}
              >
                <div
                  onPointerDown={(e) => onCardDown(s.id, e)}
                  className="flex h-10 cursor-move items-center justify-between gap-2 px-4 text-sm font-semibold text-purple-100"
                >
                  <span className="truncate">{s.label}</span>
                  {s.id !== "__all" && (
                    <span className="truncate font-mono text-[11px] text-purple-700/70 dark:text-purple-300/70">
                      #{s.id}
                    </span>
                  )}
                </div>
                <div
                  className="relative overflow-hidden rounded-b-[26px]"
                  style={{ width: CARD_W, height: CARD_H }}
                >
                  <iframe
                    key={`${s.id}-${version}`}
                    ref={(el) => {
                      if (el) frames.current.set(s.id, el);
                      else frames.current.delete(s.id);
                    }}
                    onLoad={(e) =>
                      e.currentTarget.contentWindow?.postMessage({ __cvSelect: selecting }, "*")
                    }
                    title={s.label}
                    srcDoc={docs[s.id]}
                    sandbox="allow-scripts allow-forms allow-modals allow-pointer-lock"
                    className="block h-full w-full bg-white"
                    style={{ pointerEvents: blockFrames ? "none" : "auto" }}
                  />
                </div>
              </div>
            );
          })}
          <svg
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
            width="1"
            height="1"
            aria-hidden
          >
            <defs>
              <filter
                id="cv-glow"
                filterUnits="userSpaceOnUse"
                x={-20000}
                y={-20000}
                width={40000}
                height={40000}
              >
                <feGaussianBlur stdDeviation="6" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {wires.map((w) => (
              <g key={w.key}>
                <path
                  d={w.d}
                  fill="none"
                  stroke="#a855f7"
                  strokeWidth={7}
                  filter="url(#cv-glow)"
                  opacity={0.75}
                />
                <path
                  d={w.d}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <circle r={7} fill="#e0f2fe" filter="url(#cv-glow)">
                  <animateMotion dur="2.4s" repeatCount="indefinite" path={w.d} />
                </circle>
                {w.label && (
                  <g transform={`translate(${w.mid.x}, ${w.mid.y - 16})`}>
                    <rect
                      x={-w.label.length * 4.6 - 12}
                      y={-14}
                      width={w.label.length * 9.2 + 24}
                      height={28}
                      rx={14}
                      fill="rgba(15,10,30,.92)"
                      stroke="rgba(168,85,247,.7)"
                    />
                    <text
                      textAnchor="middle"
                      dy={5}
                      fontSize={14}
                      fontWeight={600}
                      fill="#e9d5ff"
                      fontFamily="system-ui, sans-serif"
                    >
                      {w.label}
                    </text>
                  </g>
                )}
              </g>
            ))}
            {pending && (
              <g>
                <path
                  d={wirePath({ x: pending.ax, y: pending.ay }, { x: pending.mx, y: pending.my })}
                  fill="none"
                  stroke="#e879f9"
                  strokeWidth={4}
                  strokeDasharray="10 8"
                  filter="url(#cv-glow)"
                />
                <circle
                  cx={pending.ax}
                  cy={pending.ay}
                  r={9}
                  fill="#e879f9"
                  filter="url(#cv-glow)"
                />
                <circle
                  cx={pending.mx}
                  cy={pending.my}
                  r={7}
                  fill="#22d3ee"
                  filter="url(#cv-glow)"
                />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Top toolbar */}
      <div
        className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3"
        dir={dir}
      >
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border border-purple-400/40 bg-[#0d0a1a]/90 p-1.5 text-xs text-purple-100 shadow-[0_0_24px_rgba(168,85,247,.35)] backdrop-blur">
          {multi && (
            <button
              onClick={() => setSelecting((v) => !v)}
              disabled={busy}
              className={`flex items-center gap-1 rounded-full px-3 py-1.5 font-semibold transition ${selecting ? "bg-cyan-400 text-black shadow-[0_0_16px_rgba(34,211,238,.8)]" : "hover:bg-white/10"}`}
            >
              <Crosshair size={14} /> {selecting ? c.selecting : c.select}
            </button>
          )}
          <span className="px-2 text-purple-700/80 dark:text-purple-300/80">
            {c.screens(map.screens.length)} · {c.links(map.links.length)}
          </span>
          <button
            aria-label={c.zoomOut}
            title={c.zoomOut}
            onClick={() => {
              const b = boxRef.current!;
              setView((v) => zoomAt(v, b.clientWidth / 2, b.clientHeight / 2, v.z / 1.25));
            }}
            className="rounded-full p-1.5 hover:bg-white/10"
          >
            <Minus size={14} />
          </button>
          <span className="w-10 text-center tabular-nums">{Math.round(view.z * 100)}%</span>
          <button
            aria-label={c.zoomIn}
            title={c.zoomIn}
            onClick={() => {
              const b = boxRef.current!;
              setView((v) => zoomAt(v, b.clientWidth / 2, b.clientHeight / 2, v.z * 1.25));
            }}
            className="rounded-full p-1.5 hover:bg-white/10"
          >
            <Plus size={14} />
          </button>
          <button
            aria-label={c.fit}
            title={c.fit}
            onClick={fit}
            className="rounded-full p-1.5 hover:bg-white/10"
          >
            <Maximize size={14} />
          </button>
        </div>
      </div>

      {selecting && (
        <div
          className="pointer-events-none absolute inset-x-0 top-16 flex justify-center px-3"
          dir={dir}
        >
          <div className="rounded-full bg-cyan-400/15 px-4 py-1.5 text-xs font-semibold text-cyan-100 ring-1 ring-cyan-300/50 backdrop-blur">
            {pending ? c.dropHint : c.pickHint}
          </div>
        </div>
      )}
      {/* No screens yet: a small glass pill in the corner, so the canvas stays open and usable. */}
      {!selecting && !multi && (
        <div
          className="pointer-events-none absolute end-3 top-16 z-10 flex max-w-[calc(100%-1.5rem)]"
          dir={dir}
        >
          <div
            role="status"
            title={c.noScreensBody}
            className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-full border border-white/10 bg-background/80 py-1 pe-1 ps-3 text-xs text-purple-100 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl animate-in fade-in-0 slide-in-from-top-1"
          >
            <span className="min-w-0 truncate font-medium">{c.noScreens}</span>
            <button
              type="button"
              onClick={() => onSeed(c.splitPrompt, true)}
              className="shrink-0 whitespace-nowrap rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 px-3 py-1 text-xs font-semibold text-white shadow-[0_0_14px_rgba(168,85,247,.6)] transition hover:brightness-110"
            >
              {c.convertButton}
            </button>
          </div>
        </div>
      )}

      {/* Bottom: shared state note and the new-screen generator */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 px-3"
        dir={dir}
      >
        {newOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const t = newText.trim();
              if (t.length < 3) return;
              onSeed(
                c.newScreenPrompt(
                  t,
                  map.screens.map((s) => s.id),
                ),
                true,
              );
              setNewText("");
              setNewOpen(false);
            }}
            className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-cyan-300/50 bg-[#0d0a1a]/95 p-2 shadow-[0_0_24px_rgba(34,211,238,.35)] backdrop-blur"
          >
            <input
              autoFocus
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder={c.newScreenPlaceholder}
              aria-label={c.newScreenTitle}
              maxLength={400}
              className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-base text-white outline-none placeholder:text-purple-300/60 sm:text-sm"
            />
            <button
              type="submit"
              disabled={newText.trim().length < 3}
              className="shrink-0 rounded-full bg-cyan-400 px-3 py-1.5 text-xs font-bold text-black disabled:opacity-40"
            >
              {c.newScreenGo}
            </button>
            <button
              type="button"
              aria-label={c.cancel}
              onClick={() => setNewOpen(false)}
              className="shrink-0 rounded-full p-1.5 text-purple-200 hover:bg-white/10"
            >
              <X size={14} />
            </button>
          </form>
        )}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setNewOpen((v) => !v)}
            className="rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 px-5 py-2 text-sm font-bold text-white shadow-[0_0_22px_rgba(168,85,247,.7)] transition hover:scale-105"
          >
            {c.newScreen}
          </button>
        </div>
        <p className="text-[11px] text-purple-700/70 dark:text-purple-300/70">
          {multi ? `🔄 ${c.sharedState} · ` : ""}
          {c.panHint}
        </p>
      </div>
    </div>
  );
}
