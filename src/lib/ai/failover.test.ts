import { describe, expect, test } from "bun:test";
import { simulateReadableStream, type ModelMessage } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { firstWithin, textFromAttempts, type AiAttempt } from "./providers.server";
import { streamFirstWorking } from "../advisory-stream.server";
import { cleanSpec, hasImages, imagesOnly, withVisualSpec } from "./vision";

const finish = {
  type: "finish",
  finishReason: { unified: "stop", raw: "stop" },
  usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } },
};

function wordsModel(words: string[], seen?: ModelMessage[][]) {
  return new MockLanguageModelV4({
    doStream: async (opts: { prompt: ModelMessage[] }) => {
      seen?.push(opts.prompt);
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start", id: "t" },
            ...words.map((delta) => ({ type: "text-delta", id: "t", delta })),
            { type: "text-end", id: "t" },
            finish,
          ],
        }),
      };
    },
  } as never);
}
const failing = (message: string) =>
  new MockLanguageModelV4({
    doStream: async () => {
      throw Object.assign(new Error(message), { statusCode: 429 });
    },
  } as never);
/** Never sends a word (until aborted). */
const silent = () =>
  new MockLanguageModelV4({
    doStream: async ({ abortSignal }: { abortSignal?: AbortSignal }) => ({
      stream: new ReadableStream({
        start(c) {
          abortSignal?.addEventListener("abort", () => c.error(new Error("aborted")));
        },
      }),
    }),
  } as never);

const msgs: ModelMessage[] = [{ role: "user", content: "build" }];

describe("silent failover for builds", () => {
  test("a rate-limited key hands over at once and the key is told to rest", async () => {
    const failed: string[] = [];
    const attempts: AiAttempt[] = [
      { model: failing("429 quota exceeded") as never, onFail: (e) => failed.push(String(e)) },
      { model: wordsModel(["<html>", "ok", "</html>"]) as never },
    ];
    const t0 = performance.now();
    expect(await textFromAttempts(attempts, "s", msgs, { needsHtml: true })).toBe(
      "<html>ok</html>",
    );
    expect(performance.now() - t0).toBeLessThan(300);
    expect(failed.length).toBe(1);
  });

  test("a model that says nothing is dropped after its time limit", async () => {
    const attempts: AiAttempt[] = [
      { model: silent() as never, firstWordsMs: 50 },
      { model: wordsModel(["hi"]) as never },
    ];
    expect(await textFromAttempts(attempts, "s", msgs)).toBe("hi");
  });

  test("a page cut off before </html> tries the next model, and is kept if nothing better comes", async () => {
    expect(
      await textFromAttempts(
        [
          { model: wordsModel(["<html>half"]) as never },
          { model: wordsModel(["<html>full</html>"]) as never },
        ],
        "s",
        msgs,
        { needsHtml: true },
      ),
    ).toBe("<html>full</html>");
    expect(
      await textFromAttempts([{ model: wordsModel(["<html>half"]) as never }], "s", msgs, {
        needsHtml: true,
      }),
    ).toBe("<html>half");
  });

  test("only when every option fails does an error come back", async () => {
    await expect(
      textFromAttempts(
        [{ model: failing("429") as never }, { model: failing("503") as never }],
        "s",
        msgs,
      ),
    ).rejects.toThrow();
  });
});

describe("silent failover for chat streams", () => {
  test("a silent provider is skipped and a text-only one gets the written spec", async () => {
    const seen: ModelMessage[][] = [];
    const withImage: ModelMessage[] = [
      {
        role: "user",
        content: [
          { type: "text", text: "like this" },
          { type: "image", image: "data:image/png;base64,AAAA" },
        ],
      },
    ];
    const { stream } = await streamFirstWorking(
      [
        { model: silent() as never, firstWordsMs: 40 },
        {
          model: wordsModel(["Sure"], seen) as never,
          prepare: async () => withVisualSpec(withImage, '{"images":[]}'),
        },
      ],
      "s",
      withImage,
    );
    const reader = stream.getReader();
    expect((await reader.read()).value).toBe("Sure");
    const text = JSON.stringify(seen[0]);
    expect(text).toContain("VISUAL SPECIFICATION");
    expect(text).not.toContain("base64,AAAA");
  });
});

describe("vision helpers", () => {
  const withImage: ModelMessage[] = [
    {
      role: "user",
      content: [
        { type: "text", text: "copy this" },
        { type: "image", image: "data:image/png;base64,AAAA" },
      ],
    },
  ];
  test("finds images and keeps only them for the spec request", () => {
    expect(hasImages(withImage)).toBe(true);
    expect(hasImages(msgs)).toBe(false);
    const ask = imagesOnly(withImage);
    expect(ask.length).toBe(1);
    expect(JSON.stringify(ask)).toContain("base64,AAAA");
    expect(JSON.stringify(ask)).not.toContain("copy this");
  });
  test("without a spec, a text-only model is told the image could not be read", () => {
    expect(JSON.stringify(withVisualSpec(withImage, null))).toContain("could not be read");
  });
  test("spec JSON is pulled out of a fenced answer", () => {
    expect(cleanSpec('```json\n{"images":[{"kind":"sketch"}]}\n```')).toBe(
      '{"images":[{"kind":"sketch"}]}',
    );
    expect(cleanSpec("no json")).toBeNull();
  });
  test("firstWithin passes the first part through when it is quick", async () => {
    expect(await firstWithin(Promise.resolve(1), 50, new AbortController())).toBe(1);
  });
});
