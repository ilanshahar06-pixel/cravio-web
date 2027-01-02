import { describe, expect, test } from "vitest";
import { findVideo, forgetVideos, isVideoId, keepVideo, videosToDrop } from "./video-store";
import { chatFilesOf, cleanChatImages } from "./chat-images";
import { forStorage, sanitizeAdvisoryMessages, toConversation } from "./advisory-chat";
import { askFiles } from "./ask-files";

const ID = "33333333-0000-4000-8000-000000000003";
const still = "data:image/jpeg;base64,AAAA";

describe("videos kept on the device", () => {
  test("the newest stay within the limits, and the latest always does", () => {
    const v = (id: string, at: number, size = 10) => ({ id, at, size });
    expect(videosToDrop([v("a", 1), v("b", 2), v("c", 3)], 2, 100)).toEqual(["a"]);
    expect(videosToDrop([v("a", 1), v("b", 2, 95), v("c", 3)], 5, 100)).toEqual(["b"]);
    expect(videosToDrop([v("big", 9, 500)], 5, 100)).toEqual([]);
  });

  test("without a browser database it still plays in this visit, until sign-out", async () => {
    const file = new Blob(["v"]);
    const id = keepVideo(file);
    expect(isVideoId(id)).toBe(true);
    expect(await findVideo(id)).toBe(file);
    await forgetVideos();
    expect(await findVideo(id)).toBeNull();
  });
});

describe("the id travels with the message", () => {
  test("builder: kept on pictures and files, dropped when it isn't an id", () => {
    expect(cleanChatImages([{ name: "a.mp4", mime: "image/jpeg", dataUrl: still, video: ID }])[0]!.video).toBe(ID);
    expect(cleanChatImages([{ name: "a.mp4", mime: "image/jpeg", dataUrl: still, video: "javascript:1" }])[0]).not.toHaveProperty("video");
    expect(chatFilesOf([{ name: "a.mp4", video: ID }])[0]!.video).toBe(ID);
  });

  test("Advisory: survives the server and saving", () => {
    const files = askFiles([{ name: "a.mp4", mime: "image/jpeg", dataUrl: still, video: ID }]);
    const [m] = sanitizeAdvisoryMessages([{ role: "user", content: "x", files }]);
    const saved = forStorage(m!);
    expect(saved.files).toEqual([{ name: "a.mp4", kind: "image", mediaType: "image/jpeg", video: ID }]);
    expect(toConversation({ id: "c", messages: [saved] })!.messages[0]!.files![0]!.video).toBe(ID);
  });
});
