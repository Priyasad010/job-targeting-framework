/**
 * Lists the Gemini models your API key can use, so you can set MATCHER_MODEL and
 * EMBEDDING_MODEL to names that exist:  npm run ai:models
 */
import "dotenv/config";

import { GoogleGenAI } from "@google/genai";

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set in .env");

  const ai = new GoogleGenAI({ apiKey });
  const found: { name: string; actions: string[] }[] = [];

  for await (const model of await ai.models.list()) {
    const actions = model.supportedActions ?? [];
    if (actions.includes("generateContent") || actions.includes("embedContent")) {
      found.push({ name: (model.name ?? "").replace(/^models\//, ""), actions });
    }
  }

  console.log("Text generation (use for MATCHER_MODEL):");
  for (const m of found.filter((m) => m.actions.includes("generateContent")))
    console.log("  ", m.name);
  console.log("Embeddings (use for EMBEDDING_MODEL):");
  for (const m of found.filter((m) => m.actions.includes("embedContent")))
    console.log("  ", m.name);
  console.log(
    "\nFree-tier limits for each model: https://aistudio.google.com/rate-limit",
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
