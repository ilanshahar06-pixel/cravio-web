import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolveGenerationTier } from "./generation-tier";
import { isProActive } from "./credits.server";

describe("server generation entitlement", () => {
  test("a free account cannot request Turbo", () => {
    expect(resolveGenerationTier("smart", isProActive("free", null))).toBe("fast");
  });

  test("an expired subscription cannot request Turbo", () => {
    expect(resolveGenerationTier("smart", isProActive("pro", "2000-01-01"))).toBe("fast");
  });

  test("an active subscription can use Turbo", () => {
    expect(resolveGenerationTier("smart", isProActive("pro", null))).toBe("smart");
  });

  test("the existing Pro tier remains subscription-only", () => {
    expect(resolveGenerationTier("pro", false)).toBe("fast");
    expect(resolveGenerationTier("pro", true)).toBe("pro");
  });

  test("fast and unspecified tiers remain fast", () => {
    for (const entitled of [false, true]) {
      expect(resolveGenerationTier("fast", entitled)).toBe("fast");
      expect(resolveGenerationTier(undefined, entitled)).toBe("fast");
    }
  });

  test("generation resolves the tier before selecting models or thinking", () => {
    const source = readFileSync(new URL("./projects.functions.ts", import.meta.url), "utf8");
    const start = source.indexOf("async function runGeneration(");
    const generation = source.slice(start, source.indexOf("const maxSeconds", start));
    expect(generation).toContain('eq("user_id", context.userId).maybeSingle()');
    expect(generation).toContain("isProActive(userCredit.plan, userCredit.pro_until)");
    expect(generation).toContain("const tier = resolveGenerationTier(data.tier, isUserPro);");
    expect(generation.indexOf("resolveGenerationTier(data.tier, isUserPro)")).toBeLessThan(generation.indexOf("const gatewayModel"));
    expect(generation).toContain('thinking: tier === "smart" ? "medium" : "minimal"');
    expect(generation.match(/data\.tier/g)).toHaveLength(1);
  });
});