import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CravioBolt, BoltLoader, BOLT_NODES, BOLT_TRACES } from "@/components/brand/CravioBolt";

describe("CravioBolt", () => {
  it("is decoration by default and an image with a label", () => {
    expect(renderToStaticMarkup(<CravioBolt />)).toContain('aria-hidden="true"');
    const labelled = renderToStaticMarkup(<CravioBolt label="Cravio" />);
    expect(labelled).toContain('role="img"');
    expect(labelled).toContain('aria-label="Cravio"');
  });

  it("the still line uses the text colour and draws every trace and node", () => {
    const html = renderToStaticMarkup(<CravioBolt />);
    expect(html).toContain('stroke="currentColor"');
    expect(html.match(/<circle/g)).toHaveLength(BOLT_NODES.length);
    expect(html.match(/<path/g)).toHaveLength(1 + BOLT_TRACES.length);
    expect(html).not.toContain("cb-draw");
  });

  it("each animated look carries only what it needs", () => {
    const fill = renderToStaticMarkup(<CravioBolt variant="fill" />);
    expect(fill).toContain("cb-fill");
    expect(fill).not.toContain("cb-draw-neon");
    const neon = renderToStaticMarkup(<CravioBolt variant="neon" />);
    expect(neon).toContain("cb-draw-neon");
    expect(neon).not.toContain('class="cb-fill"');
    const auto = renderToStaticMarkup(<CravioBolt variant="auto" loop={false} />);
    expect(auto).toContain("cb-draw-fill");
    expect(auto).toContain("cb-draw-neon");
    expect(auto).toContain("cravio-bolt-once");
  });

  it("two bolts on one page never share gradient ids", () => {
    const html = renderToStaticMarkup(<><CravioBolt variant="fill" /><CravioBolt variant="fill" /></>);
    const ids = [...html.matchAll(/id="([^"]+)-fill"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it("the loader announces itself", () => {
    const html = renderToStaticMarkup(<BoltLoader label="Loading…" />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading…");
  });
});
