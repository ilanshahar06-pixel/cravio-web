import { streamText, type ModelMessage } from "ai";
import { aiErrorMessage } from "./ai-gateway.server";

type Model = Parameters<typeof streamText>[0]["model"];
type ProviderOptions = Parameters<typeof streamText>[0]["providerOptions"];

/**
 * Tries each model in turn and returns the first one's answer as a text stream.
 * A model counts as working once it sends its first words; until then a failure moves to the next.
 * `onDone` receives the full text when the stream ends.
 */
export async function streamFirstWorking(
  attempts: { model: Model; providerOptions?: ProviderOptions }[],
  system: string,
  messages: ModelMessage[],
  onDone?: (text: string) => Promise<unknown> | void,
): Promise<ReadableStream<string>> {
  let lastError: unknown;
  for (const attempt of attempts) {
    const result = streamText({
      model: attempt.model,
      system,
      messages,
      providerOptions: attempt.providerOptions,
    });
    const parts = result.fullStream[Symbol.asyncIterator]();
    // Wait for the first words (or an error) before committing to this model.
    let first = "";
    let failed = false;
    try {
      for (;;) {
        const next = await parts.next();
        if (next.done) break;
        if (next.value.type === "error") {
          lastError = next.value.error;
          failed = true;
          break;
        }
        if (next.value.type === "text-delta" && next.value.text) {
          first = next.value.text;
          break;
        }
      }
    } catch (err) {
      lastError = err;
      failed = true;
    }
    if (failed || !first) {
      console.error(
        "Advisory model failed",
        String((lastError as Error)?.message ?? lastError).slice(0, 200),
      );
      continue;
    }
    let full = first;
    return new ReadableStream<string>({
      start(controller) {
        controller.enqueue(first);
      },
      // Each pull delivers one piece of text, skipping the model's non-text signals
      // (a pull that delivers nothing would leave the reader waiting).
      async pull(controller) {
        try {
          for (;;) {
            const next = await parts.next();
            if (next.done) {
              // Save before closing: the server may stop once the response ends.
              try {
                await onDone?.(full);
              } catch (err) {
                console.error("Saving the advisory answer failed", err);
              }
              controller.close();
              return;
            }
            if (next.value.type === "error") throw next.value.error;
            if (next.value.type === "text-delta" && next.value.text) {
              full += next.value.text;
              controller.enqueue(next.value.text);
              return;
            }
          }
        } catch (err) {
          console.error("Advisory stream broke", err);
          controller.error(new Error(aiErrorMessage(err)));
        }
      },
      cancel() {
        void parts.return?.();
      },
    });
  }
  throw new Error(lastError ? aiErrorMessage(lastError) : "השרתים עמוסים כרגע. נסה שוב בעוד דקה.");
}
