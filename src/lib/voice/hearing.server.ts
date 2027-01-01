// The models that can listen, in the order to try them. Hearing needs Gemini: every key of the
// pool in turn, then the gateway.
import type { generateText } from "ai";
import { readPools, rotate } from "../ai/key-pools";

type Model = Parameters<typeof generateText>[0]["model"];

export async function hearingModels(): Promise<Model[]> {
  const models: Model[] = [];
  const pools = readPools(process.env);
  if (pools.gemini.length) {
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
    for (const key of rotate("gemini-hear", pools.gemini).slice(0, 4))
      models.push(createGoogleGenerativeAI({ apiKey: key })("gemini-flash-lite-latest") as unknown as Model);
  }
  const apiKey = process.env.LOVABLE_API_KEY;
  if (apiKey) {
    const { createLovableAiGatewayProvider } = await import("../ai-gateway.server");
    models.push(createLovableAiGatewayProvider(apiKey)("google/gemini-3-flash-preview") as unknown as Model);
  }
  return models;
}
