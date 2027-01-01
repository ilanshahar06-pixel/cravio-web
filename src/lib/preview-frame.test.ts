import { describe, expect, test } from "bun:test";
import { PICK_HOOK, RESUME_COMMAND, pickCommand } from "./pinpoint";
import { builderPreviewDoc, builderPreviewKey } from "./preview-frame";

/** Runs PICK_HOOK against a tiny fake page and returns handles to drive it like the builder does. */
function bootPickHook() {
  const docListeners: Record<string, ((e: unknown) => void)[]> = {};
  const winListeners: Record<string, ((e: unknown) => void)[]> = {};
  const posted: unknown[] = [];
  const parent = { postMessage: (m: unknown) => posted.push(m) };
  const el = () => ({ style: {} as Record<string, string>, parentNode: null as unknown, textContent: "" });
  const body = { appendChild: (n: { parentNode: unknown }) => { n.parentNode = body; } };
  const button = { tagName: "BUTTON", id: "go", className: "cta", innerText: "Start", getAttribute: () => null, getBoundingClientRect: () => ({ left: 10, top: 10, width: 50, height: 20, bottom: 30 }) };
  let rafCalls = 0;
  const win: Record<string, unknown> = { requestAnimationFrame: () => { rafCalls++; return 1; } };
  const document = {
    body,
    documentElement: {},
    createElement: el,
    addEventListener: (t: string, f: (e: unknown) => void) => { (docListeners[t] ??= []).push(f); },
    getAnimations: () => [],
    querySelectorAll: () => [],
    referrer: "https://cravio.test/build",
  };
  const addEventListener = (t: string, f: (e: unknown) => void) => { (winListeners[t] ??= []).push(f); };
  const src = PICK_HOOK.replace(/^<script>/, "").replace(/<\/script>$/, "");
  new Function("window", "document", "parent", "addEventListener", "innerWidth", "innerHeight", src)(win, document, parent, addEventListener, 400, 300);
  const send = (data: unknown, source: unknown = parent, origin = "https://cravio.test") => winListeners.message.forEach((f) => f({ data, source, origin }));
  const click = () => {
    let prevented = false;
    let stopped = false;
    docListeners.click.forEach((f) => f({ target: button, preventDefault: () => { prevented = true; }, stopPropagation: () => { stopped = true; } }));
    return { prevented, stopped };
  };
  const raf = () => { (win.requestAnimationFrame as (cb: () => void) => number)(() => {}); };
  return { send, click, raf, posted, isOn: () => (win.__cravioPickOn as () => boolean)(), rafCalls: () => rafCalls };
}

describe("pick mode is switched live, never by reloading the preview", () => {
  test("the preview page and frame key are the same whether picking is on or off", () => {
    const doc = builderPreviewDoc("dark", "<html><body><canvas></canvas></body></html>");
    expect(doc).toContain(PICK_HOOK);
    // The doc has no picking/marking input at all; building it twice gives the same page.
    expect(builderPreviewDoc("dark", "<html><body><canvas></canvas></body></html>")).toBe(doc);
    expect(builderPreviewKey("2026-12-23T10:00:00Z", "dark", 0)).toBe(builderPreviewKey("2026-12-23T10:00:00Z", "dark", 0));
    expect(builderPreviewKey("2026-12-23T10:00:00Z", "dark", 0)).not.toContain("pick");
  });

  test("the hook starts idle: clicks reach the creation untouched", () => {
    const h = bootPickHook();
    expect(h.isOn()).toBe(false);
    expect(h.click()).toEqual({ prevented: false, stopped: false });
    expect(h.posted).toHaveLength(0);
  });

  test("postMessage turns picking on: a click is caught, reported and pauses the frame loop", () => {
    const h = bootPickHook();
    h.send(pickCommand(true));
    expect(h.isOn()).toBe(true);
    expect(h.click()).toEqual({ prevented: true, stopped: true });
    expect(h.posted[0]).toMatchObject({ __cravioPick: 'button#go "Start"', __cravioPickEl: { tag: "button", id: "go" } });
    const before = h.rafCalls();
    h.raf();
    expect(h.rafCalls()).toBe(before); // held while paused
    h.send(RESUME_COMMAND);
    expect(h.rafCalls()).toBe(before + 1); // the held frame runs on resume
  });

  test("turning picking off resumes a paused creation and lets clicks through again", () => {
    const h = bootPickHook();
    h.send(pickCommand(true));
    h.click();
    const before = h.rafCalls();
    h.raf();
    h.send(pickCommand(false));
    expect(h.isOn()).toBe(false);
    expect(h.rafCalls()).toBe(before + 1);
    expect(h.click()).toEqual({ prevented: false, stopped: false });
  });

  test("only the builder can switch it: messages from elsewhere are ignored", () => {
    const h = bootPickHook();
    h.send(pickCommand(true), { postMessage() {} });
    expect(h.isOn()).toBe(false);
    h.send(pickCommand(true), undefined, "https://evil.test");
    expect(h.isOn()).toBe(false);
  });
});
