import { describe, expect, test } from "bun:test";
import {
  AI_SFX_COPY,
  aiSfxErrorText,
  aiSfxId,
  isOwnSfx,
  readSfxFileName,
  sfxErrorCode,
  sfxFileName,
  sfxFolderUrl,
  sfxHash,
  sfxRequest,
} from "./ai-sfx";
import { sfxRuntime, sfxWirePrompt } from "./sfx";

const BASE = "https://abc.supabase.co";
const USER = "11111111-2222-3333-4444-555555555555";

describe("ai sound effects", () => {
  test("same request, same hash; different length, different hash", async () => {
    const a = await sfxHash("דלת חורקת", 2);
    expect(a).toMatch(/^[0-9a-f]{12}$/);
    expect(await sfxHash("  דלת   חורקת ", 2)).toBe(a);
    expect(await sfxHash("דלת חורקת", 4)).not.toBe(a);
  });
  test("file names keep the Hebrew prompt and nothing else is read", async () => {
    const h = await sfxHash("דלת חורקת", 0);
    const name = sfxFileName(h, "דלת חורקת");
    expect(name).toMatch(/^[0-9a-f]{12}~[A-Za-z0-9_-]+\.mp3$/);
    expect(readSfxFileName(name)).toEqual({ hash: h, prompt: "דלת חורקת" });
    expect(readSfxFileName("evil.mp3")).toBeNull();
    expect(readSfxFileName("abcdefabcdef~%%%.mp3")).toBeNull();
  });
  test("only the person's own stored sounds go into a game", async () => {
    const h = await sfxHash("boom", 0);
    const url = sfxFolderUrl(BASE, USER) + sfxFileName(h, "boom");
    expect(isOwnSfx({ id: aiSfxId(h), prompt: "boom", url }, BASE, USER)).toBe(true);
    expect(isOwnSfx({ id: aiSfxId(h), prompt: "boom", url: "https://evil.com/x.mp3" }, BASE, USER)).toBe(false);
    expect(isOwnSfx({ id: aiSfxId(h), prompt: "boom", url }, BASE, "other-user")).toBe(false);
    expect(isOwnSfx({ id: "ai_000000000000", prompt: "boom", url }, BASE, USER)).toBe(false);
  });
  test("request and errors", () => {
    const r = sfxRequest("door", "k", 2);
    expect(r.url).toContain("/v1/sound-generation");
    expect((r.init.headers as Record<string, string>)["xi-api-key"]).toBe("k");
    expect(JSON.parse(r.init.body as string)).toMatchObject({ text: "door", duration_seconds: 2 });
    expect(JSON.parse(sfxRequest("door", "k", 0).init.body as string).duration_seconds).toBeUndefined();
    expect(sfxErrorCode(401)).toBe("SFX_KEY_INVALID");
    expect(sfxErrorCode(429)).toBe("SFX_RATE_LIMIT");
    expect(aiSfxErrorText("he", "Error: SFX_NO_PROVIDER")).toBe(AI_SFX_COPY.he.errors.SFX_NO_PROVIDER);
    expect(aiSfxErrorText("he", "other")).toBeNull();
  });
  test("copy in all languages", () => {
    const keys = Object.keys(AI_SFX_COPY.en).sort();
    for (const l of ["he", "ar", "ru", "es"] as const) {
      expect(Object.keys(AI_SFX_COPY[l]).sort()).toEqual(keys);
      expect(Object.keys(AI_SFX_COPY[l].errors).sort()).toEqual(Object.keys(AI_SFX_COPY.en.errors).sort());
    }
  });
  test("the game runtime plays AI sounds from their files", () => {
    const played: string[] = [];
    class FakeAudio {
      paused = true;
      volume = 1;
      currentTime = 0;
      preload = "";
      constructor(public src: string) {}
      play() {
        played.push(this.src);
        return Promise.resolve();
      }
      cloneNode() {
        return new FakeAudio(this.src);
      }
    }
    const win: Record<string, unknown> = { addEventListener() {}, removeEventListener() {} };
    new Function("window", "Audio", sfxRuntime(["jump"], [{ id: "ai_abcdefabcdef", url: "https://x/a.mp3" }]))(win, FakeAudio);
    const sfx = win.CravioSFX as { play: (n: string) => void; names: string[] };
    expect(sfx.names).toEqual(["jump", "ai_abcdefabcdef"]);
    sfx.play("ai_abcdefabcdef");
    expect(played).toEqual(["https://x/a.mp3"]);
    expect(sfxWirePrompt(["jump"], [{ id: "ai_abcdefabcdef", prompt: 'door "creak"' }])).toContain('"ai_abcdefabcdef" (door  creak )');
  });
  test("a prompt cannot break out of the script", () => {
    expect(sfxRuntime([], [{ id: "ai_abcdefabcdef", url: "https://x/</script>.mp3" }])).not.toContain("</script>");
  });
});
