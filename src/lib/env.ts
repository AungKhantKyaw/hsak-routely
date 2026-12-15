import { z } from "zod";

const chatEnvSchema = z.object({
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1),
  GEMINI_MODEL: z.string().min(1).default("gemini-2.5-flash"),
});

export type ChatEnv = { apiKey: string; modelId: string };

/**
 * Server-only chat configuration. Throws a readable error (no values) when
 * the API key is missing so the route can surface a friendly 503.
 */
export function getChatEnv(env: NodeJS.ProcessEnv = process.env): ChatEnv {
  const parsed = chatEnvSchema.safeParse({
    GOOGLE_GENERATIVE_AI_API_KEY: env.GOOGLE_GENERATIVE_AI_API_KEY,
    GEMINI_MODEL: env.GEMINI_MODEL,
  });
  if (!parsed.success) {
    throw new Error(
      "Trip chat is not configured: set GOOGLE_GENERATIVE_AI_API_KEY (and optionally GEMINI_MODEL) in the server environment.",
    );
  }
  return {
    apiKey: parsed.data.GOOGLE_GENERATIVE_AI_API_KEY,
    modelId: parsed.data.GEMINI_MODEL,
  };
}
