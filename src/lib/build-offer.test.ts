import { describe, expect, test } from "bun:test";
import { extractBuildOffer, MAX_OFFER_PROMPT_CHARS, OFFER_BUILD_RULE, OFFER_MARKER } from "./build-offer";

describe("CRAVIO_OFFER_BUILD", () => {
  test("the rule asks for the marker only in building conversations", () => {
    expect(OFFER_BUILD_RULE).toContain(OFFER_MARKER);
    expect(OFFER_BUILD_RULE).toMatch(/Never write it for trivia/);
  });

  test("extracts the prompt and strips the line", () => {
    const text = "Great idea! Here's a plan:\n\n1. Grid\n2. Scores\n\nCRAVIO_OFFER_BUILD: Build a neon snake game with scores";
    expect(extractBuildOffer(text)).toEqual({
      content: "Great idea! Here's a plan:\n\n1. Grid\n2. Scores",
      offer: "Build a neon snake game with scores",
    });
  });

  test("Hebrew, bold-wrapped marker", () => {
    const r = extractBuildOffer("תוכנית מעולה.\n**CRAVIO_OFFER_BUILD:** בנה אפליקציית משימות עם תזכורות");
    expect(r.content).toBe("תוכנית מעולה.");
    expect(r.offer).toBe("בנה אפליקציית משימות עם תזכורות");
  });

  test("no marker: untouched, no offer", () => {
    const t = "The capital of France is **Paris**.";
    expect(extractBuildOffer(t)).toEqual({ content: t, offer: null });
  });

  test("a partly streamed marker is hidden, ordinary words are not", () => {
    expect(extractBuildOffer("Plan ready.\nCRAVIO_OF").content).toBe("Plan ready.");
    expect(extractBuildOffer("Plan ready.\nCRAVIO_OFFER_BUILD:").offer).toBeNull();
    expect(extractBuildOffer("Plan ready.\nCRAVIO_OFFER_BUILD:").content).toBe("Plan ready.");
    expect(extractBuildOffer("I like CRA").content).toBe("I like CRA");
  });

  test("the prompt is capped", () => {
    const r = extractBuildOffer(`x\n${OFFER_MARKER} ${"a".repeat(5000)}`);
    expect(r.offer!.length).toBe(MAX_OFFER_PROMPT_CHARS);
  });
});
