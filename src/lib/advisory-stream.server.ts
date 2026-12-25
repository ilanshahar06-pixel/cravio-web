import { streamText, type ModelMessage, type TextStreamPart, type ToolSet } from "ai";
import { aiErrorMessage } from "./ai-gateway.server";
import { firstWithin, type AiAttempt } from "./ai/providers.server";

/**
 * Tries each model in turn and returns the first one's answer as a text stream.
 * A model counts as working once it sends its first words; until then a failure moves to the next.
 *
 * The server reads the whole answer by itself and passes it on while the browser listens, so
 * `onDone` (saving) still runs if the browser leaves halfway. `finished` settles after that;
 * hand it to the platform's waitUntil so the work isn't cut off.
 */
export async function streamFirstWorking(
  attempts: AiAttempt[],
  system: string,
  messages: ModelMessage[],
  onDone?: (text: string) => Promise<unknown> | void,
): Promise<{ stream: ReadableStream<string>; finished: Promise<void> }> {
  let lastError: unknown;
  for (const [index, attempt] of attempts.entries()) {
    // The last try has no first-words limit: when every provider is slow, the answer still comes.
    const limitMs = index < attempts.length - 1 ? attempt.firstWordsMs : undefined;
    const ctrl = new AbortController();
    let parts: AsyncIterator<TextStreamPart<ToolSet>> | null = null;
    // Wait for the first words (or an error, or the time limit) before committing to this model.
    let first = "";
    let failed = false;
    try {
      const msgs = attempt.prepare ? await attempt.prepare() : messages;
      const result = streamText({
        model: attempt.model,
        system,
        messages: msgs,
        abortSignal: ctrl.signal,
        ...(attempt.providerOptions ? { providerOptions: attempt.providerOptions } : {}),
        ...(attempt.maxOutputTokens ? { maxOutputTokens: attempt.maxOutputTokens } : {}),
      });
      parts = result.fullStream[Symbol.asyncIterator]();
      for (;;) {
        const next = limitMs
          ? await firstWithin(parts.next(), limitMs, ctrl)
          : await parts.next();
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
      // Move on at once: the next key, model or provider takes over silently.
      ctrl.abort();
      if (!failed) lastError = new Error("empty answer");
      attempt.onFail?.(lastError);
      continue;
    }
    const reader = parts as AsyncIterator<TextStreamPart<ToolSet>>;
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
          const next = await reader.next();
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
