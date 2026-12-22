import { describe, expect, test } from "bun:test";
import { CRAVIO_A_RECORD, CRAVIO_HOST, DOMAIN_COPY, dnsRecordsFor, evaluateDns, isApex, normalizeDomain } from "./domains";

describe("custom domains", () => {
  test("normalizes and rejects bad names", () => {
    expect(normalizeDomain(" https://Play.MyGame.com/path?x=1 ")).toBe("play.mygame.com");
    expect(normalizeDomain("mygame.com:443")).toBe("mygame.com");
    expect(normalizeDomain("localhost")).toBeNull();
    expect(normalizeDomain("-bad-.com")).toBeNull();
    expect(normalizeDomain("my game.com")).toBeNull();
    expect(normalizeDomain("x.lovable.app")).toBeNull();
    expect(normalizeDomain("1.2.3.4")).toBeNull();
  });
  test("apex or subdomain", () => {
    expect(isApex("mygame.com")).toBe(true);
    expect(isApex("play.mygame.com")).toBe(false);
    expect(isApex("pizza.co.il")).toBe(true);
    expect(isApex("app.pizza.co.il")).toBe(false);
  });
  test("records to add", () => {
    expect(dnsRecordsFor("mygame.com", "tok")).toEqual([
      { type: "A", name: "@", value: CRAVIO_A_RECORD },
      { type: "TXT", name: "_cravio-verify", value: "cravio-verify=tok" },
    ]);
    expect(dnsRecordsFor("play.pizza.co.il", "tok")).toEqual([
      { type: "CNAME", name: "play", value: CRAVIO_HOST },
      { type: "TXT", name: "_cravio-verify.play", value: "cravio-verify=tok" },
    ]);
  });
  test("checking DNS answers", () => {
    const tok = "abc";
    expect(evaluateDns("play.x.com", tok, { cname: [`${CRAVIO_HOST}.`], a: [], txt: ['"cravio-verify=abc"'] }).ok).toBe(true);
    expect(evaluateDns("x.com", tok, { cname: [], a: [CRAVIO_A_RECORD], txt: ["cravio-verify=abc"] }).ok).toBe(true);
    expect(evaluateDns("x.com", tok, { cname: [], a: ["1.1.1.1"], txt: ["cravio-verify=abc"] })).toEqual({ pointing: false, verified: true, ok: false });
    expect(evaluateDns("x.com", tok, { cname: [], a: [CRAVIO_A_RECORD], txt: ["cravio-verify=zzz"] }).verified).toBe(false);
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(DOMAIN_COPY.en).sort();
    for (const c of Object.values(DOMAIN_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
  });
});
