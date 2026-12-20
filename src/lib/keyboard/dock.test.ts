import { describe, expect, test } from "bun:test";
import { dockBox, keyboardOpen } from "./dock";

describe("keyboard dock", () => {
  test("the layout takes the visible area, so the bar sits on the keyboard", () => {
    expect(dockBox({ height: 412.4, offsetTop: 0 }, 844)).toEqual({ height: 412, top: 0 });
    expect(dockBox({ height: 400, offsetTop: 230.6 }, 844)).toEqual({ height: 400, top: 231 });
    expect(dockBox(null, 844)).toEqual({ height: 844, top: 0 });
    expect(dockBox({ height: 0, offsetTop: 5 }, 700)).toEqual({ height: 700, top: 0 });
  });
  test("keyboard detection ignores small toolbars", () => {
    expect(keyboardOpen({ height: 800, offsetTop: 0 }, 844)).toBe(false);
    expect(keyboardOpen({ height: 420, offsetTop: 0 }, 844)).toBe(true);
    expect(keyboardOpen(null, 844)).toBe(false);
  });
});
