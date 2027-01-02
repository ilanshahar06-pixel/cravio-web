import { readSimReport, withSimHook, type SimReport } from "./hook";

export function isSimulationMessage(event: Pick<MessageEvent, "source" | "origin">, frameWindow: Window | null): boolean {
  return frameWindow !== null && event.source === frameWindow && event.origin === "null";
}

/** Plays the creation in a hidden phone-sized frame and returns what the playtest saw. */
export function runSimulation(
  code: string,
  opts: { width?: number; height?: number; timeout?: number } = {},
): Promise<SimReport | null> {
  const { width = 390, height = 760, timeout = 12_000 } = opts;
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts allow-forms");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    // In the viewport but invisible: browsers pause animation frames in off-screen frames, which
    // would stop the playtest from ever reporting.
    Object.assign(frame.style, {
      position: "fixed",
      left: "0",
      top: "0",
      zIndex: "-1",
      width: `${width}px`,
      height: `${height}px`,
      border: "0",
      opacity: "0",
      pointerEvents: "none",
    });
    let done = false;
    const finish = (r: SimReport | null) => {
      if (done) return;
      done = true;
      window.removeEventListener("message", onMsg);
      clearTimeout(timer);
      frame.remove();
      resolve(r);
    };
    const onMsg = (e: MessageEvent) => {
      if (!isSimulationMessage(e, frame.contentWindow)) return;
      const r = readSimReport(e.data);
      if (r) finish(r);
    };
    const timer = setTimeout(() => finish(null), timeout);
    window.addEventListener("message", onMsg);
    frame.srcdoc = withSimHook(code);
    document.body.appendChild(frame);
  });
}
