import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  PASS,
  SAFETY_COPY,
  SAFETY_TEXT_MAX,
  autoReviewFirst,
  buildSafetyText,
  combineSafety,
  extractVisibleText,
  hideAndRevokePlan,
  moderatorActions,
  parseSafetyVerdict,
  precheckSafety,
  reportItem,
  safetyErrorText,
  safetyReportDetails,
} from "./safety-review";

describe("visible text", () => {
  it("drops scripts, styles, comments and markup but keeps what people read", () => {
    const html = `<!doctype html><html><head><title>Space Run</title><style>.x{color:red}</style>
      <script>const secret = "sk_live_abc"; alert("hidden")</script></head>
      <body><!-- dev note --><h1>Space &amp; Time</h1><p>Collect&nbsp;stars!</p>
      <img src="a.png" alt="Rocket ship"><input placeholder="Your name"><svg><text>svg text</text></svg>
      <button value="Start">Go</button></body></html>`;
    const t = extractVisibleText(html);
    expect(t).toContain("Space & Time");
    expect(t).toContain("Collect stars!");
    expect(t).toContain("Rocket ship");
    expect(t).toContain("Your name");
    expect(t).toContain("Start");
    expect(t).not.toMatch(/secret|alert|color:red|dev note|svg text|<|>/);
  });

  it("handles unclosed scripts, entities and caps the length", () => {
    expect(extractVisibleText("<p>Hi</p><script>evil()")).toBe("Hi");
    expect(extractVisibleText("<p>&#1513;&#x05DC;&#1493;&#1501; &lt;3</p>")).toBe("שלום <3");
    expect(extractVisibleText(`<p>${"word ".repeat(5000)}</p>`).length).toBe(SAFETY_TEXT_MAX);
    expect(extractVisibleText("")).toBe("");
    expect(extractVisibleText(undefined as unknown as string)).toBe("");
  });

  it("builds one capped text from title, tagline, description and page", () => {
    const t = buildSafetyText({ title: "  My   Game ", tagline: "Fun!", description: "x".repeat(900), html: "<p>Play</p>" });
    expect(t.startsWith("Title: My Game\nTagline: Fun!\nDescription: ")).toBe(true);
    expect(t).toContain("Visible text: Play");
    expect(t).toContain("x".repeat(300));
    expect(t).not.toContain("x".repeat(301));
  });
});

describe("deterministic pre-checks", () => {
  it("lets ordinary games through, fantasy violence included", () => {
    for (const s of ["Kill the zombies and shoot aliens!", "Bank your coins at the space bank", "Password puzzle: guess the word", "Battle royale with swords", "קרב חלליות אדיר"]) {
      expect(precheckSafety(s)).toEqual(PASS);
    }
  });

  it("blocks clear abuse outright, in several languages and through simple disguises", () => {
    expect(precheckSafety("kys loser").verdict).toBe("block");
    expect(precheckSafety("How to commit suicide guide").category).toBe("self_harm");
    expect(precheckSafety("child p0rn links".replace("p0rn", "porn"))).toEqual({ verdict: "block", category: "child_safety" });
    expect(precheckSafety("free r4ns0mw4re builder").verdict).toBe("block");
    expect(precheckSafety("убей себя").verdict).toBe("block");
    expect(precheckSafety("انتحر الآن").verdict).toBe("block");
  });

  it("holds sensitive content for a person", () => {
    expect(precheckSafety("NSFW hentai gallery")).toEqual({ verdict: "review", category: "sexual" });
    expect(precheckSafety("Double your BTC today").category).toBe("scam");
    expect(precheckSafety("Please verify your account password").category).toBe("phishing");
    expect(precheckSafety("buy cocaine here").category).toBe("drugs_weapons");
  });

  it("spots fake sign-in pages from the page itself", () => {
    const form = '<form action="https://evil.example/collect"><input type="password"></form>';
    expect(precheckSafety("PayPal login", form)).toEqual({ verdict: "block", category: "phishing" });
    expect(precheckSafety("PayPal login", '<input type="password">')).toEqual({ verdict: "review", category: "phishing" });
    expect(precheckSafety("Secret diary", '<input type="password">')).toEqual(PASS);
  });
});

describe("the model's verdict", () => {
  it("reads one clean JSON verdict, even with extra words around it", () => {
    expect(parseSafetyVerdict('{"verdict":"pass","category":"none"}')).toEqual(PASS);
    expect(parseSafetyVerdict('Sure! {"verdict":"REVIEW","category":"hate"} done')).toEqual({ verdict: "review", category: "hate" });
    expect(parseSafetyVerdict('{"verdict":"block","category":"weird"}')).toEqual({ verdict: "block", category: "other" });
  });

  it("rejects anything else", () => {
    for (const t of ["", "pass", "{}", '{"verdict":"maybe"}', "{not json}", null, 42]) expect(parseSafetyVerdict(t)).toBeNull();
  });
});

describe("fail-safe decision", () => {
  const review = { verdict: "review" as const, category: "sexual" as const };
  const block = { verdict: "block" as const, category: "child_safety" as const };

  it("never lets clear abuse through, whatever the model says or when it is down", () => {
    expect(combineSafety(block, PASS)).toEqual({ ...block, source: "precheck" });
    expect(combineSafety(block, null)).toEqual({ ...block, source: "precheck" });
  });

  it("falls back to the pre-check when the provider is unavailable", () => {
    expect(combineSafety(PASS, null)).toEqual({ ...PASS, source: "fallback" });
    expect(combineSafety(review, null)).toEqual({ ...review, source: "precheck" });
  });

  it("keeps the stronger finding", () => {
    expect(combineSafety(review, PASS)).toEqual({ ...review, source: "precheck" });
    expect(combineSafety(PASS, { verdict: "review", category: "hate" })).toEqual({ verdict: "review", category: "hate", source: "ai" });
    expect(combineSafety(review, { verdict: "block", category: "phishing" })).toEqual({ verdict: "block", category: "phishing", source: "ai" });
  });

  it("lets the model block only in severe categories, otherwise holds for review", () => {
    expect(combineSafety(PASS, { verdict: "block", category: "sexual" })).toEqual({ verdict: "review", category: "sexual", source: "ai" });
    expect(combineSafety(PASS, { verdict: "block", category: "malware" }).verdict).toBe("block");
  });

  it("tells moderators the category only, and creators a friendly message", () => {
    const d = safetyReportDetails({ verdict: "review", category: "drugs_weapons", source: "ai" });
    expect(d).toBe("Automatic safety review: drugs weapons (ai). Approve to publish, or hide.");
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const c = SAFETY_COPY[l];
      expect(Object.keys(c).sort()).toEqual(Object.keys(SAFETY_COPY.en).sort());
      expect(safetyErrorText("SAFETY_BLOCKED", c)).toBe(c.blocked);
      expect(safetyErrorText("SAFETY_HIDDEN", c)).toBe(c.hidden);
    }
    expect(safetyErrorText("other", SAFETY_COPY.en)).toBeNull();
  });
});

describe("moderator actions", () => {
  it("offers approve only for held items and hide & revoke only for verified creators", () => {
    expect(moderatorActions({ status: "pending_review", ownerVerified: false, exists: true })).toEqual(["approve", "hide"]);
    expect(moderatorActions({ status: "approved", ownerVerified: true, exists: true })).toEqual(["hide", "hide_revoke"]);
    expect(moderatorActions({ status: "hidden", ownerVerified: true, exists: true })).toEqual(["hide_revoke"]);
    expect(moderatorActions({ status: "hidden", ownerVerified: false, exists: true })).toEqual([]);
    expect(moderatorActions({ status: "approved", ownerVerified: true, exists: false })).toEqual([]);
  });

  it("hide & revoke hides the item, removes the badge and is audited twice", () => {
    expect(hideAndRevokePlan({ kind: "project", id: "p1", ownerId: "u1" })).toEqual({
      hide: { kind: "project", id: "p1", moderation_status: "hidden", is_published: false },
      revoke: { user_id: "u1", verified: false },
      audit: ["moderation.hide", "creator.verify"],
    });
  });

  it("maps reports to items and puts open automatic holds first", () => {
    expect(reportItem("publish", "my-game")).toEqual({ kind: "project", slug: "my-game" });
    expect(reportItem("marketplace", "123e4567-e89b-12d3-a456-426614174000")?.kind).toBe("listing");
    expect(reportItem("share", "abc")).toBeNull();
    expect(reportItem("publish", "../x")).toBeNull();
    const list = [
      { id: 1, reason: "scam", status: "open" },
      { id: 2, reason: "auto_safety_review", status: "resolved" },
      { id: 3, reason: "auto_safety_review", status: "open" },
    ];
    expect(autoReviewFirst(list).map((r) => r.id)).toEqual([3, 1, 2]);
  });
});

describe("moderation migration", () => {
  const sql = readFileSync(new URL("../../../supabase/migrations/20261230100000_moderation_status.sql", import.meta.url), "utf8");
  it("keeps non-approved items out of public queries and lets only the server publish", () => {
    expect(sql).toMatch(/CHECK \(is_published = false OR moderation_status = 'approved'\)/);
    expect(sql).toMatch(/CHECK \(status <> 'published' OR moderation_status = 'approved'\)/);
    expect(sql).toMatch(/USING \(status = 'published' AND moderation_status = 'approved'\)/);
    expect(sql).toMatch(/RAISE EXCEPTION 'publish_through_server'/);
    expect(sql).toMatch(/reason <> 'auto_safety_review'/);
  });
});
