import { aiAttempts, textFromAttempts } from "./ai/providers.server";

/**
 * One short answer from a fast model. Uses the same rotating key pools and silent failover as
 * the advisory (Groq, Gemini, OpenAI, then the Lovable AI gateway).
 */
export async function quickText(system: string, prompt: string): Promise<string> {
  const messages = [{ role: "user" as const, content: prompt }];
  const attempts = await aiAttempts(messages, {
    purpose: "chat",
    gatewayModel: "google/gemini-3-flash-preview",
    thinking: "minimal",
    firstWordsMs: 12_000,
  });
  if (!attempts.length) throw new Error("שירות ה-AI לא מוגדר");
  return textFromAttempts(attempts, system, messages);
}

/** The first JSON object in a model's answer. */
export function parseJsonObject(text: string): unknown {
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s < 0 || e <= s) return null;
  try {
    return JSON.parse(text.slice(s, e + 1));
  } catch {
    return null;
  }
}
