import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export function createLovableAiGatewayProvider(lovableApiKey: string) {
  return createOpenAICompatible({
    name: "lovable",
    baseURL: "https://ai.gateway.lovable.dev/v1",
    headers: {
      "Lovable-API-Key": lovableApiKey,
      "X-Lovable-AIG-SDK": "vercel-ai-sdk",
    },
  });
}

/** Turns raw AI Gateway errors into clear Hebrew messages. */
export function aiErrorMessage(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  const status = (e as { statusCode?: number; status?: number } | null)?.statusCode
    ?? (e as { status?: number } | null)?.status;
  const s = raw.toLowerCase();
  if (status === 429 || s.includes("429") || s.includes("rate limit") || s.includes("too many requests")) {
    return "יותר מדי בקשות ברגע זה. חכה כמה שניות ונסה שוב.";
  }
  if (status === 402 || s.includes("402") || s.includes("payment required") || s.includes("insufficient")) {
    return "מאגר ה-AI של Cravio נגמר כרגע (חיוב נדרש בצד השירות). זה לא קשור לקרדיטים היומיים שלך — נסה שוב מאוחר יותר.";
  }
  if (s.includes("token") && s.includes("exceed")) {
    return "הפרויקט גדול מדי לבקשה אחת. נסה לפצל את הבקשה לשלבים קטנים.";
  }
  if (s.includes("abort")) return "היצירה בוטלה.";
  return raw || "שגיאה לא ידועה ביצירה";
}
