import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

/** One short answer from a fast model: Gemini when Cravio has a key, else the Lovable gateway. */
export async function quickText(system: string, prompt: string): Promise<string> {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.gemini_api_kea;
  if (geminiKey) {
    try {
      const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
      const google = createGoogleGenerativeAI({ apiKey: geminiKey });
      return (
        await generateText({
          model: google("gemini-flash-lite-latest") as unknown as Parameters<
            typeof generateText
          >[0]["model"],
          system,
          prompt,
        })
      ).text;
    } catch (e) {
      console.warn("[quickText] gemini failed, using gateway", e);
    }
  }
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("שירות ה-AI לא מוגדר");
  const model = createLovableAiGatewayProvider(apiKey)("google/gemini-3-flash-preview");
  return (await generateText({ model, system, prompt })).text;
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
