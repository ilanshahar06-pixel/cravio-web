import { describe, expect, test } from "bun:test";
import { frameAttachment, frameSize, liveTurnFiles, LIVE_EXTRA_COPY, MAX_FRAME_WIDTH, otherFacing } from "./camera";
import { voiceSystemRules } from "./live";

const JPEG = `data:image/jpeg;base64,${"A".repeat(400)}`;

describe("Live camera", () => {
  test("frames are resized to at most ~900px, keeping their shape", () => {
    expect(frameSize(1920, 1080)).toEqual({ width: MAX_FRAME_WIDTH, height: 504 });
    expect(frameSize(720, 1280).height).toBe(MAX_FRAME_WIDTH);
    expect(frameSize(640, 480)).toEqual({ width: 640, height: 480 });
    expect(frameSize(0, 0)).toEqual({ width: 0, height: 0 });
    expect(MAX_FRAME_WIDTH).toBeGreaterThanOrEqual(768);
    expect(MAX_FRAME_WIDTH).toBeLessThanOrEqual(1024);
  });

  test("front/rear switch", () => {
    expect(otherFacing("user")).toBe("environment");
    expect(otherFacing("environment")).toBe("user");
  });

  test("a captured frame becomes an image attachment; junk does not", () => {
    const f = frameAttachment(JPEG, new Date(2026, 0, 1, 9, 5, 7));
    expect(f).toMatchObject({ kind: "image", mediaType: "image/jpeg", name: "camera-090507.jpg" });
    expect(frameAttachment("data:,")).toBeNull();
    expect(frameAttachment("data:text/html;base64,AAAA")).toBeNull();
    expect(frameAttachment(null)).toBeNull();
  });

  test("the frame goes first with attached files, at most 4", () => {
    const frame = frameAttachment(JPEG)!;
    const doc = { name: "a.txt", kind: "text" as const, mediaType: "text/plain", text: "hi" };
    expect(liveTurnFiles(null, [])).toBeUndefined();
    expect(liveTurnFiles(frame, [doc])?.map((f) => f.name)).toEqual([frame.name, "a.txt"]);
    expect(liveTurnFiles(frame, [doc, doc, doc, doc])?.length).toBe(4);
  });

  test("spoken replies stay short; vision rule only with a picture or file", () => {
    const plain = voiceSystemRules("warm", "en");
    expect(plain).toMatch(/one or two natural sentences/);
    expect(plain).not.toMatch(/camera/);
    expect(voiceSystemRules("warm", "he", true)).toMatch(/camera/);
  });

  test("copy in the 5 core languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(LIVE_EXTRA_COPY[l].camera.length).toBeGreaterThan(3);
    expect(LIVE_EXTRA_COPY.he.camera).not.toBe(LIVE_EXTRA_COPY.en.camera);
    expect(LIVE_EXTRA_COPY.fr.camera).toBe(LIVE_EXTRA_COPY.en.camera);
  });
});
