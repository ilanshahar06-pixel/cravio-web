import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PlansGrid } from "@/components/CreditPlansModal";
import { priceCents } from "@/lib/payments/stripe";
import { CREDIT_PLANS } from "@/lib/credit-plans";

const render = (billing: boolean, interval: "month" | "year") =>
  renderToStaticMarkup(
    createElement(PlansGrid, {
      lang: "en",
      billing,
      interval,
      onInterval: () => {},
      selected: "creator",
      onSelect: () => {},
      currentPlan: null,
      pending: null,
      onChoose: () => {},
    }),
  );

describe("plans grid: monthly / yearly switch", () => {
  test("the switch shows even without live checkout (billing = false)", () => {
    const html = render(false, "month");
    expect(html).toContain('aria-label="Monthly / Yearly"');
    expect(html).toContain(">Monthly<");
    expect(html).toContain(">Yearly");
    expect(html).toContain('data-billing="preview"');
  });

  test("monthly prices per month", () => {
    const html = render(false, "month");
    for (const p of CREDIT_PLANS) expect(html).toContain(`$${p.price}`);
    expect(html).toContain('aria-checked="true"');
  });

  test("yearly prices per year, for every plan, with or without live checkout", () => {
    for (const billing of [false, true]) {
      const html = render(billing, "year");
      for (const p of CREDIT_PLANS) {
        const yearly = priceCents(p.id, "year") / 100;
        expect(html).toContain(yearly.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(yearly) ? 0 : 2 }));
      }
      expect(html).toMatch(/\/\s?year|per year/i);
    }
  });
});
