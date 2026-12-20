import { describe, expect, test } from "bun:test";
import { HIDE_AFTER, nextFold, type FoldState } from "./composer-visibility";

const box = { scrollHeight: 3000, clientHeight: 600 };
const roll = (tops: number[], focused = false, start: FoldState = { hidden: false, run: 0 }) => {
  let s = start;
  for (let i = 1; i < tops.length; i++)
    s = nextFold(s, { ...box, top: tops[i]!, lastTop: tops[i - 1]! }, focused);
  return s;
};

describe("composer folding", () => {
  test("scrolling down through a long stream folds the bar", () => {
    expect(roll([500, 520, 540, 560, 580]).hidden).toBe(true);
  });
  test("a small nudge does not", () => {
    expect(roll([500, 510, 520]).hidden).toBe(false);
  });
  test("scrolling up brings it back", () => {
    expect(roll([800, 780, 750], false, { hidden: true, run: 0 }).hidden).toBe(false);
  });
  test("reaching the newest message brings it back", () => {
    expect(roll([2300, 2390], false, { hidden: true, run: 0 }).hidden).toBe(false);
  });
  test("never hides while typing", () => {
    expect(roll([500, 600, 700], true).hidden).toBe(false);
  });
  test("a short stream never folds", () => {
    const s = nextFold(
      { hidden: false, run: HIDE_AFTER },
      { top: 100, lastTop: 0, scrollHeight: 700, clientHeight: 600 },
      false,
    );
    expect(s.hidden).toBe(false);
  });
  test("changing direction restarts the count", () => {
    expect(roll([500, 540, 530, 560]).hidden).toBe(false);
  });
});
