import { describe, expect, test } from "bun:test";
import { injectScript, hasScript } from "./inject";
import { SFX_IDS, SFX_PRESETS, sfxRuntime, sfxWirePrompt } from "./sfx";
import { extractUiStrings, guessLang, sanitizeDict, worldRuntime } from "./world";
import { isRoomCode, roomCode, roomHelperScript, roomUrl } from "./room";
import { MYSTERY_PRIZES, drawPrize } from "./mystery";
import { TOOLS_COPY } from "./copy";
import { appJwt, pkcs1ToPkcs8, signState, verifyState, githubEnv } from "../github/app.server";

describe("inject", () => {
  test("adds before </body> and replaces on repeat", () => {
    let h = "<html><body><p>x</p></body></html>";
    h = injectScript(h, "cravio-sfx", "var a=1;");
    expect(h).toContain('<script id="cravio-sfx">\nvar a=1;\n</script>\n</body>');
    h = injectScript(h, "cravio-sfx", "var a=2;");
    expect(h.match(/cravio-sfx/g)!.length).toBe(1);
    expect(h).toContain("var a=2;");
    expect(hasScript(h, "cravio-sfx")).toBe(true);
    expect(injectScript("<p>no body</p>", "x", "</script>")).toContain("<\\/script>");
  });
  test("dollar signs in code survive", () => {
    const h = injectScript(injectScript("<body></body>", "a", "x"), "a", "var s='$&$1';");
    expect(h).toContain("var s='$&$1';");
  });
});

describe("sfx", () => {
  test("every effect has steps", () => {
    for (const id of SFX_IDS) expect(SFX_PRESETS[id].length).toBeGreaterThan(0);
  });
  test("runtime runs and plays with a fake audio context", () => {
    let started = 0;
    const node = () => ({
      connect() {},
      start() {
        started++;
      },
      stop() {},
      gain: param(),
      frequency: param(),
      type: "",
      buffer: null,
    });
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    class AC {
      state = "running";
      currentTime = 0;
      sampleRate = 8000;
      destination = {};
      createGain = node;
      createOscillator = node;
      createBufferSource = node;
      createBiquadFilter = node;
      createBuffer() {
        return { getChannelData: () => new Float32Array(8000) };
      }
      resume() {}
    }
    const win: Record<string, unknown> = {
      AudioContext: AC,
      addEventListener() {},
      removeEventListener() {},
    };
    new Function("window", sfxRuntime(["jump", "explosion"]))(win);
    const sfx = win.CravioSFX as { play: (n: string) => void; names: string[] };
    expect(sfx.names).toEqual(["jump", "explosion"]);
    sfx.play("explosion");
    sfx.play("laser"); // not included: silent
    expect(started).toBe(2);
    expect(sfxWirePrompt(["coin"])).toContain('"coin"');
  });
});

describe("world mode", () => {
  const html = `<html><head><title>T</title></head><body><h1>Score</h1><button title="Start game">Play &amp; win</button><input placeholder="Your name"><script>el.textContent = "Game over";</script><style>.a{}</style><p>123</p></body></html>`;
  test("extracts visible strings", () => {
    const s = extractUiStrings(html);
    expect(s).toEqual(
      expect.arrayContaining(["Score", "Play & win", "Start game", "Your name", "Game over"]),
    );
    expect(s).not.toContain("123");
    expect(s).not.toContain("T");
  });
  test("sanitizes the model's answer", () => {
    const d = sanitizeDict(
      { Score: { he: "ניקוד", en: "Score", xx: "?" }, Other: { he: "x" }, Bad: 3 },
      ["Score", "Bad"],
    );
    expect(d).toEqual({ Score: { he: "ניקוד", en: "Score" } });
    expect(sanitizeDict(null, [])).toEqual({});
  });
  test("guesses the source language", () => {
    expect(guessLang(["שלום"])).toBe("he");
    expect(guessLang(["مرحبا"])).toBe("ar");
    expect(guessLang(["Привет"])).toBe("ru");
    expect(guessLang(["¿Hola?"])).toBe("es");
    expect(guessLang(["Hi"])).toBe("en");
  });
  test("runtime is valid ES5-ish JS", () => {
    expect(() => new Function(worldRuntime({ Score: { he: "ניקוד" } }, "en"))).not.toThrow();
  });
});

describe("rooms", () => {
  test("codes", () => {
    const c = roomCode();
    expect(isRoomCode(c)).toBe(true);
    expect(isRoomCode("abcde")).toBe(false);
    expect(isRoomCode("AB0O1")).toBe(false);
    expect(roomUrl("https://x.y", "my game", "ABCDE")).toBe("https://x.y/p/my%20game?room=ABCDE");
    expect(() => new Function(roomHelperScript())).not.toThrow();
  });
});

describe("mystery box", () => {
  test("odds add to 100 and map to prizes", () => {
    expect(MYSTERY_PRIZES.reduce((n, p) => n + p.weight, 0)).toBe(100);
    expect(drawPrize(0).id).toBe("credits5");
    expect(drawPrize(0.49).id).toBe("credits5");
    expect(drawPrize(0.5).id).toBe("credits10");
    expect(drawPrize(0.7).id).toBe("discount10");
    expect(drawPrize(0.9).id).toBe("discount50");
    expect(drawPrize(0.985).id).toBe("credits100");
    expect(drawPrize(0.995).id).toBe("proDay");
    expect(drawPrize(1).id).toBe("proDay");
  });
  test("distribution", () => {
    const n: Record<string, number> = {};
    for (let i = 0; i < 10000; i++) {
      const id = drawPrize(i / 10000).id;
      n[id] = (n[id] ?? 0) + 1;
    }
    expect(n.credits5).toBe(5000);
    expect(n.credits100).toBe(100);
    expect(n.proDay).toBe(100);
  });
});

describe("copy", () => {
  test("all languages have every key", () => {
    const keys = Object.keys(TOOLS_COPY.en).sort();
    for (const l of ["he", "ar", "ru", "es"] as const) {
      expect(Object.keys(TOOLS_COPY[l]).sort()).toEqual(keys);
      expect(Object.keys(TOOLS_COPY[l].sfxNames).sort()).toEqual([...SFX_IDS].sort());
      expect(TOOLS_COPY[l].domainSteps.length).toBe(4);
    }
  });
});

describe("github app", () => {
  test("env needs every secret", () => {
    expect(githubEnv({})).toBeNull();
    expect(
      githubEnv({
        GITHUB_APP_ID: "1",
        GITHUB_APP_SLUG: "s",
        GITHUB_APP_PRIVATE_KEY: "k",
        GITHUB_APP_CLIENT_ID: "c",
        GITHUB_APP_CLIENT_SECRET: "x",
      })?.slug,
    ).toBe("s");
  });
  test("signs a JWT that verifies, from a PKCS#1 key", async () => {
    const pair = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
    // PKCS#8 = header (26 bytes for a 2048-bit key) + PKCS#1; rebuild it from the inner key.
    const pkcs1 = pkcs8.subarray(26);
    expect([...pkcs1ToPkcs8(pkcs1)]).toEqual([...pkcs8]);
    const pem = `-----BEGIN RSA PRIVATE KEY-----\n${btoa(String.fromCharCode(...pkcs1))}\n-----END RSA PRIVATE KEY-----`;
    const jwt = await appJwt(
      { appId: "42", slug: "s", privateKey: pem, clientId: "c", clientSecret: "x" },
      1000,
    );
    const [h, b, sig] = jwt.split(".");
    expect(JSON.parse(atob(b.replace(/-/g, "+").replace(/_/g, "/")))).toEqual({
      iat: 940,
      exp: 1540,
      iss: "42",
    });
    const raw = Uint8Array.from(
      atob(sig.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (sig.length % 4)) % 4)),
      (ch) => ch.charCodeAt(0),
    );
    expect(
      await crypto.subtle.verify(
        "RSASSA-PKCS1-v1_5",
        pair.publicKey,
        raw,
        new TextEncoder().encode(`${h}.${b}`),
      ),
    ).toBe(true);
  });
  test("install state is signed and expires", async () => {
    process.env.GITHUB_APP_CLIENT_SECRET = "test-secret";
    const s = await signState("u1", "p1", 1_000_000);
    expect(await verifyState(s, 1_000_000 + 60_000)).toEqual({ userId: "u1", projectId: "p1" });
    expect(await verifyState(s, 1_000_000 + 31 * 60_000)).toBeNull();
    expect(await verifyState(s.replace("u1", "u2"), 1_000_000)).toBeNull();
  });
});
