import { describe, expect, test } from "bun:test";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { streamFirstWorking } from "./advisory-stream.server";

const finish = {
  type: "finish",
  finishReason: { unified: "stop", raw: "stop" },
  usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } },
};

function wordsModel(words: string[]) {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "text-start", id: "t" },
          ...words.map((delta) => ({ type: "text-delta", id: "t", delta })),
          { type: "text-end", id: "t" },
          finish,
        ],
      }),
    }),
  } as never);
}

const brokenModel = () =>
  new MockLanguageModelV4({
    doStream: async () => {
      throw new Error("503 high demand");
    },
  } as never);

async function readAll(stream: ReadableStream<string>) {
  const pieces: string[] = [];
  const reader = stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return pieces;
    pieces.push(value);
  }
}

describe("advisory streaming", () => {
  test("a busy model is skipped and the next one streams word by word", async () => {
    let saved = "";
    const { stream, finished } = await streamFirstWorking(
      [{ model: brokenModel() as never }, { model: wordsModel(["Hi ", "there", "!"]) as never }],
      "system",
      [{ role: "user", content: "hello" }],
      (text) => {
        saved = text;
      },
    );
    expect(await readAll(stream)).toEqual(["Hi ", "there", "!"]);
    await finished;
    expect(saved).toBe("Hi there!");
  });

  test("the answer is still read and saved after the browser leaves", async () => {
    let saved = "";
    const { stream, finished } = await streamFirstWorking(
      [{ model: wordsModel(["One ", "two ", "three"]) as never }],
      "system",
      [{ role: "user", content: "hello" }],
      (text) => {
        saved = text;
      },
    );
    await stream.cancel();
    await finished;
    expect(saved).toBe("One two three");
  });

  test("when every model fails, the call fails with a message", async () => {
    await expect(
      streamFirstWorking([{ model: brokenModel() as never }], "s", [
        { role: "user", content: "x" },
      ]),
    ).rejects.toThrow();
  });
});
