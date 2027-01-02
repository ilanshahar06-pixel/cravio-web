import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authErrorKind } from "./auth/redirect";
import { CORE_LANGS } from "./langs";
import { afterVisible, isTransientNetworkError, NETWORK_ERROR_COPY, retryDropped, retryDroppedDelay } from "./network-error";

describe("dropped connections", () => {
  it.each(["Load failed", "Failed to fetch", "NetworkError when attempting to fetch resource."])("%s is recognized", (m) => {
    expect(isTransientNetworkError(new TypeError(m))).toBe(true);
    expect(isTransientNetworkError(m)).toBe(true);
    expect(authErrorKind(new Error(m))).toBe("network");
  });

  it("real bugs, server answers and missing page files are not", () => {
    for (const e of [new TypeError("undefined is not an object"), new Error("Unauthorized"), new TypeError("Failed to fetch dynamically imported module: /a.js"), null, undefined, {}])
      expect(isTransientNetworkError(e)).toBe(false);
  });

  it("is retried twice, after 800ms and 1600ms, and nothing else is", () => {
    vi.stubGlobal("window", {});
    const e = new TypeError("Load failed");
    expect([0, 1, 2].map((n) => retryDropped(n, e))).toEqual([true, true, false]);
    expect(retryDropped(0, new Error("Unauthorized"))).toBe(false);
    expect([0, 1].map(retryDroppedDelay)).toEqual([800, 1600]);
    vi.unstubAllGlobals();
    if (typeof window === "undefined") expect(retryDropped(0, e)).toBe(false);
  });

  it("is explained in he/en/ar/ru/es, never in technical words", () => {
    const texts = CORE_LANGS.map((l) => NETWORK_ERROR_COPY[l]);
    for (const c of texts) {
      expect(c.title.trim() && c.text.trim()).toBeTruthy();
      expect(isTransientNetworkError(c.text)).toBe(false);
    }
    expect(new Set(texts.map((c) => c.text)).size).toBe(CORE_LANGS.length);
  });
});

describe("waiting for the page to be visible", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const page = (state: DocumentVisibilityState) => {
    const target = new EventTarget();
    return Object.assign(target, {
      visibilityState: state,
      go(s: DocumentVisibilityState) {
        this.visibilityState = s;
        target.dispatchEvent(new Event("visibilitychange"));
      },
    });
  };

  it("waits while hidden, starts over when hidden again, and runs once", () => {
    const p = page("hidden");
    const fn = vi.fn();
    afterVisible(fn, 300, p as unknown as Document);
    vi.advanceTimersByTime(1000);
    p.go("visible");
    vi.advanceTimersByTime(200);
    p.go("hidden");
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
    p.go("visible");
    vi.advanceTimersByTime(300);
    p.go("visible");
    vi.advanceTimersByTime(1000);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("can be cancelled", () => {
    const fn = vi.fn();
    afterVisible(fn, 300, page("visible") as unknown as Document)();
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
  });
});
