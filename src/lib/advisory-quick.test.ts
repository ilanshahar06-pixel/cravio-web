import { describe, expect, test } from "bun:test";
import { isQuickQuestion } from "./advisory-chat";

describe("advisory fast path", () => {
  test("short direct questions are quick", () => {
    expect(isQuickQuestion("מה זה React?")).toBe(true);
    expect(isQuickQuestion("How do I center a div?")).toBe(true);
  });
  test("long, detailed, file or code requests are not", () => {
    expect(isQuickQuestion("תסביר לי בפירוט איך עובד SSR")).toBe(false);
    expect(isQuickQuestion("write a plan for my startup step by step")).toBe(false);
    expect(isQuickQuestion("what is this?", true)).toBe(false);
    expect(isQuickQuestion("x".repeat(300))).toBe(false);
    expect(isQuickQuestion("fix:\n```js\nfoo()\n```")).toBe(false);
    expect(isQuickQuestion("   ")).toBe(false);
  });
});
