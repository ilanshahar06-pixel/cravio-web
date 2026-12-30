import { describe, expect, it } from "vitest";
import { fadeEdges } from "./useScrollFades";

const box = (o: Partial<Record<"scrollTop" | "scrollHeight" | "clientHeight" | "scrollLeft" | "scrollWidth" | "clientWidth", number>>) => ({
  scrollTop: 0, scrollHeight: 100, clientHeight: 100, scrollLeft: 0, scrollWidth: 100, clientWidth: 100, ...o,
});

describe("scroll fades", () => {
  it("fades only the edges with more content", () => {
    expect(fadeEdges(box({}), "y")).toBe("");
    expect(fadeEdges(box({ scrollHeight: 300 }), "y")).toBe("bottom");
    expect(fadeEdges(box({ scrollHeight: 300, scrollTop: 100 }), "y")).toBe("top bottom");
    expect(fadeEdges(box({ scrollHeight: 300, scrollTop: 200 }), "y")).toBe("top");
  });
  it("sideways rows, left to right and right to left", () => {
    expect(fadeEdges(box({ scrollWidth: 300 }), "x")).toBe("right");
    expect(fadeEdges(box({ scrollWidth: 300, scrollLeft: 200 }), "x")).toBe("left");
    // RTL: scrollLeft goes negative from the right-hand start.
    expect(fadeEdges(box({ scrollWidth: 300, scrollLeft: -1 }), "x")).toBe("left");
    expect(fadeEdges(box({ scrollWidth: 300, scrollLeft: -200 }), "x")).toBe("right");
  });
});
