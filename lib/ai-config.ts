/** OpenRouter models — best first. Override with OPENROUTER_PRIMARY_MODEL in env. */
export const AI_MODEL_CHAIN = [
  process.env.OPENROUTER_PRIMARY_MODEL,
  "google/gemini-2.0-flash-001",
  "anthropic/claude-3.5-sonnet",
  "openai/gpt-4o",
  "openai/gpt-4o-mini",
].filter((m): m is string => Boolean(m));

export const AI_GENERATION = {
  maxQuestionsPerRequest: 10,
  temperature: 0.35,
  maxTokens: 12000,
  timeoutMs: 100_000,
  maxRetriesPerModel: 2,
} as const;
