import { streamText, type ModelMessage } from "ai";
import { aiErrorMessage } from "./ai-gateway.server";

type Model = Parameters<typeof streamText>[0]["model"];
type ProviderOptions = Parameters<typeof streamText>[0]["providerOptions"];

/**
 * Tries each model in turn and returns the first one's answer as a text stream.
 * A model counts as working once it sends its first words; until then a failure moves to the next.
 *
 * The server reads the whole answer by itself and passes it on while the browser listens, so
 * `onDone` (saving) still runs if the browser leaves halfway. `finished` settles after that;
 * hand it to the platform's waitUntil so the work isn't cut off.
 */
export async function streamFirstWorking(
  attempts: { model: Model; providerOptions?: ProviderOptions }[],
  system: string,
  messages: ModelMessage[],
  onDone?: (text: string) => Promise<unknown> | void,
): Promise<{ stream: ReadableStream<string>; finished: Promise<void> }> {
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
    let listening = true;
    let controller!: ReadableStreamDefaultController<string>;
    const stream = new ReadableStream<string>({
      start(c) {
        controller = c;
        c.enqueue(first);
      },
      cancel() {
        // The browser left: keep reading the answer so it can still be saved.
        listening = false;
      },
    });
    const send = (piece: string) => {
      if (!listening) return;
      try {
        controller.enqueue(piece);
      } catch {
        listening = false;
      }
    };
    const finished = (async () => {
      let failure: unknown;
      try {
        for (;;) {
          const next = await parts.next();
          if (next.done) break;
          if (next.value.type === "error") throw next.value.error;
          if (next.value.type === "text-delta" && next.value.text) {
            full += next.value.text;
            send(next.value.text);
          }
        }
        // Save before closing: the server may stop once the response ends.
        try {
          await onDone?.(full);
        } catch (err) {
          console.error("Saving the advisory answer failed", err);
        }
      } catch (err) {
        console.error("Advisory stream broke", err);
        failure = err;
      }
      if (!listening) return;
      try {
        if (failure) controller.error(new Error(aiErrorMessage(failure)));
        else controller.close();
      } catch {
        // already closed
      }
    })();
    return { stream, finished };
  }
  throw new Error(lastError ? aiErrorMessage(lastError) : "השרתים עמוסים כרגע. נסה שוב בעוד דקה.");
}
