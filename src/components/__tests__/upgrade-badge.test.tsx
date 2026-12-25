import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UpgradeBadge } from "@/components/UpgradeBadge";
import { ProMark } from "@/components/GlassSheet";

describe("Upgrade badge", () => {
  test("renders nothing for Pro people", () => {
    expect(renderToStaticMarkup(createElement(UpgradeBadge, { isPro: true }))).toBe("");
  });
  test("shows for free people and when the plan isn't known yet", () => {
    expect(renderToStaticMarkup(createElement(UpgradeBadge, { isPro: false }))).toContain("<button");
    expect(renderToStaticMarkup(createElement(UpgradeBadge, {}))).toContain("<button");
  });
  test("the Pro mark is a small label", () => {
    expect(renderToStaticMarkup(createElement(ProMark))).toContain("PRO");
  });
});
