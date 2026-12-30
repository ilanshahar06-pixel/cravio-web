import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { FAQ_CATEGORIES, FAQ_COPY, filterFaq, normalizeFaqText } from "./faq";

const LANGS = ["he", "en", "ar", "ru", "es"] as const;

describe("support FAQ", () => {
  it("the same questions, in the same categories, in all five languages", () => {
    const ids = FAQ_COPY.en.items.map((f) => `${f.id}:${f.cat}`);
    for (const l of LANGS) {
      const c = FAQ_COPY[l];
      expect(c.items.map((f) => `${f.id}:${f.cat}`), l).toEqual(ids);
      for (const f of c.items) {
        expect(f.q.trim(), `${l}.${f.id}`).not.toBe("");
        expect(f.a.length, `${l}.${f.id}`).toBeGreaterThan(20);
      }
      for (const k of FAQ_CATEGORIES) expect(c.cats[k], `${l}.${k}`).toBeTruthy();
    }
    // Every category has answers.
    for (const k of FAQ_CATEGORIES) expect(FAQ_COPY.en.items.some((f) => f.cat === k)).toBe(true);
    expect(FAQ_COPY.he.cats).toEqual({ credits: "קרדיטים ומנויים", build: "בנייה ועריכה", publish: "פרסום ושיתוף", account: "חשבון ותקלות" });
  });

  it("search matches every word in the question or answer, any case, and respects the category", () => {
    const en = FAQ_COPY.en.items;
    expect(filterFaq(en, "", "all")).toHaveLength(en.length);
    expect(filterFaq(en, "PASSWORD", "all").map((f) => f.id)).toEqual(["password"]);
    expect(filterFaq(en, "cancel subscription", "all").map((f) => f.id)).toContain("cancel");
    expect(filterFaq(en, "subscription", "build")).toEqual([]);
    expect(filterFaq(en, "", "publish").every((f) => f.cat === "publish")).toBe(true);
    expect(filterFaq(en, "zzqx", "all")).toEqual([]);
    expect(filterFaq(FAQ_COPY.he.items, "סיסמה", "all").map((f) => f.id)).toEqual(["password"]);
    expect(filterFaq(FAQ_COPY.es.items, "contrasena", "all").map((f) => f.id)).toEqual(["password"]);
  });

  it("normalizes accents, Hebrew points and spaces", () => {
    expect(normalizeFaqText("  Contraseña   OLVIDÉ ")).toBe("contrasena olvide");
    expect(normalizeFaqText("שָׁלוֹם")).toBe("שלום");
  });

  it("/support shows the searchable FAQ (no database calls in it)", () => {
    const page = readFileSync(new URL("../../routes/support.tsx", import.meta.url), "utf8");
    expect(page).toMatch(/<SupportFaq \/>/);
    const comp = readFileSync(new URL("../../components/support/SupportFaq.tsx", import.meta.url), "utf8");
    expect(comp).toMatch(/aria-expanded=\{isOpen\}/);
    expect(comp).not.toMatch(/supabase|useServerFn/);
  });
});
