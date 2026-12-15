import { describe, expect, test } from "bun:test";
import {
  anchorOf,
  describeAnnotations,
  isMeaningful,
  rectFromDrag,
  simplifyStroke,
  smoothPath,
  colorOf,
  type Annotation,
} from "./annotations";

describe("annotations", () => {
  test("drags in any direction make the same box, kept inside the preview", () => {
    expect(rectFromDrag([0.6, 0.5], [0.2, 0.1])).toEqual({
      x: 0.2,
      y: 0.1,
      w: 0.39999999999999997,
      h: 0.4,
    });
    expect(rectFromDrag([-0.2, 0.5], [0.3, 1.4]).h).toBe(0.5);
  });

  test("drawings drop crowded points but keep the end", () => {
    const pts: [number, number][] = Array.from({ length: 50 }, (_, i) => [i / 1000, 0.5]);
    const out = simplifyStroke(pts);
    expect(out.length).toBeLessThan(20);
    expect(out[out.length - 1]).toEqual([0.049, 0.5]);
  });

  test("anchors", () => {
    expect(anchorOf({ kind: "note", x: 0.1, y: 0.2, text: "a" })).toEqual([0.1, 0.2]);
    expect(anchorOf({ kind: "shape", x: 0.2, y: 0.2, w: 0.4, h: 0.2 })).toEqual([
      0.4, 0.30000000000000004,
    ]);
    expect(
      anchorOf({
        kind: "stroke",
        points: [
          [0, 0],
          [0.5, 1],
        ],
      }),
    ).toEqual([0.25, 0.5]);
  });

  test("empty notes, dots and tiny shapes are dropped", () => {
    expect(isMeaningful({ kind: "note", x: 0, y: 0, text: "  " })).toBe(false);
    expect(isMeaningful({ kind: "stroke", points: [[0, 0]] })).toBe(false);
    expect(isMeaningful({ kind: "shape", x: 0, y: 0, w: 0.001, h: 0.3 })).toBe(false);
  });

  test("the request names positions and elements in the person's language", () => {
    const list: Annotation[] = [
      { kind: "note", x: 0.35, y: 0.2, text: "make it pink" },
      { kind: "shape", x: 0.4, y: 0.5, w: 0.2, h: 0.2 },
    ];
    const he = describeAnnotations(list, ['button "Start"', null], "he");
    expect(he).toContain('1. הערה ב-(x 35%, y 20%) על button "Start": "make it pink"');
    expect(he).toContain("2. סימנתי אזור ב-(x 50%, y 60%)");
    expect(describeAnnotations(list, [], "en")).toContain("Circled an area at (x 50%, y 60%)");
  });

  test("the request opens with the visual-changes line and mentions the image", () => {
    const list: Annotation[] = [{ kind: "shape", x: 0.4, y: 0.5, w: 0.2, h: 0.2, color: "cyan" }];
    const he = describeAnnotations(list, [], "he", { image: true });
    expect(he.startsWith("בבקשה החל את השינויים החזותיים האלה")).toBe(true);
    expect(he).toContain("בתמונה המצורפת");
    expect(describeAnnotations(list, [], "en").startsWith("Please apply these visual changes")).toBe(true);
    expect(describeAnnotations(list, [], "en")).not.toContain("attached image");
  });

  test("colors and smooth paths", () => {
    expect(colorOf({})).toBe("#c084fc");
    expect(colorOf({ color: "amber" })).toBe("#fbbf24");
    expect(smoothPath([])).toBe("");
    expect(smoothPath([[0.1, 0.2], [0.3, 0.4]])).toBe("M10 20L30 40");
    const d = smoothPath([[0, 0], [0.5, 0.5], [1, 0]]);
    expect(d).toBe("M0 0Q50 50 75 25L100 0");
  });
});
