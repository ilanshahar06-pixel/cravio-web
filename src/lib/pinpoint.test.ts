import { describe, expect, test } from "bun:test";
import { elementLabel, PICK_HOOK, pinpointInstruction, readPick } from "./pinpoint";

const msg = {
  __cravioPick: 'button#go "Start"',
  __cravioPickEl: {
    tag: "BUTTON",
    id: "go",
    cls: "cta big",
    text: "Start",
    rect: [0.1, 0.2, 0.3, 0.05],
  },
};

describe("pinpoint", () => {
  test("reads a pick from the preview", () => {
    const p = readPick(msg)!;
    expect(p.tag).toBe("button");
    expect(p.rect).toEqual([0.1, 0.2, 0.3, 0.05]);
    expect(p.desc).toBe('button#go "Start"');
  });
  test("cleans what the creation sent", () => {
    const p = readPick({
      __cravioPick: "x",
      __cravioPickEl: { tag: "<img onerror=x>", id: "a<b>", rect: ["no", 9, -5] },
    })!;
    expect(p.tag).toBe("imgonerrorx");
    expect(p.id).toBe("a b ");
    expect(p.rect).toEqual([0, 2, 0, 0]);
    expect(readPick({ other: 1 })).toBeNull();
    expect(readPick(null)).toBeNull();
    // An older preview sends only the description.
    expect(readPick({ __cravioPick: 'h1 "Hi"' })?.tag).toBe("div");
  });
  test("names the element and keeps the request about it only", () => {
    const p = readPick(msg)!;
    expect(elementLabel(p)).toBe('<button id="go" class="cta big"> "Start"');
    expect(pinpointInstruction(p, "  make it   pink ", "en")).toBe(
      'Change only the element <button id="go" class="cta big"> "Start" and nothing else in the creation. Request: make it pink',
    );
    expect(pinpointInstruction(p, "להגדיל", "he")).toContain("שנה רק את האלמנט");
  });
  test("the hook pauses, reports and resumes", () => {
    for (const w of [
      "__cravioPickEl",
      "__cravioPickEsc",
      "resume",
      "requestAnimationFrame",
      "getAnimations",
    ])
      expect(PICK_HOOK).toContain(w);
    expect(PICK_HOOK).toContain("m.source!==parent");
  });
});
