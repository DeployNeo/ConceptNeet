import type { Difficulty, Question, Subject } from "@/types";
import { getAppUrl, getOpenRouterApiKey } from "@/lib/env";
import { AI_GENERATION, AI_MODEL_CHAIN } from "@/lib/ai-config";
import { buildNEETQuestionPrompt, flattenExplanation } from "@/lib/ai-prompts";
import { normalizeScientificContent } from "@/lib/scientific-text";
import { parseJsonArray } from "@/lib/json-repair";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

interface AIGeneratedQuestion {
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: Difficulty;
  topic: string;
  questionType?: string;
  ncertRef?: string;
  solvingTimeSeconds?: number;
}

export async function generateNEETQuestions(
  subject: Subject,
  count: number,
  difficulty: Difficulty = "medium",
  topic?: string
): Promise<Question[]> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  const safeCount = Math.min(Math.max(count, 1), AI_GENERATION.maxQuestionsPerRequest);
  const prompt = buildNEETQuestionPrompt(subject, safeCount, difficulty, topic);
  let lastError: Error | null = null;

  for (const model of AI_MODEL_CHAIN) {
    for (let attempt = 0; attempt < AI_GENERATION.maxRetriesPerModel; attempt++) {
      try {
        const content = await fetchOpenRouterCompletion(apiKey, model, prompt);
        const parsed = parseAndValidateQuestions(content);
        const unique = dedupeQuestions(parsed);

        if (unique.length === 0) {
          throw new Error("AI returned no valid questions");
        }

        return unique.slice(0, safeCount).map((q, i) => ({
          id: `ai-${Date.now()}-${i}`,
          subject,
          topic: q.topic,
          text: q.text,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          difficulty: q.difficulty,
          source: "ai" as const,
        }));
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        const msg = lastError.message;
        const retryable =
          msg.includes("429") ||
          msg.includes("502") ||
          msg.includes("503") ||
          msg.includes("timeout") ||
          msg.includes("parse") ||
          msg.includes("valid");

        if (retryable && attempt < AI_GENERATION.maxRetriesPerModel - 1) {
          await sleep(msg.includes("429") ? 2500 * (attempt + 1) : 600 * (attempt + 1));
          continue;
        }
      }
    }
  }

  throw lastError ?? new Error("AI question generation failed after all models");
}

async function fetchOpenRouterCompletion(
  apiKey: string,
  model: string,
  prompt: string
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_GENERATION.timeoutMs);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": getAppUrl(),
        "X-Title": "NEETAce",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are India's top NEET UG paper setter. Output ONLY valid JSON. Use LaTeX in $...$ for ALL formulas and chemical equations — NEVER HTML <sup>/<sub>. Double-check correctAnswer (0=A,1=B,2=C,3=D). No markdown fences.",
          },
          { role: "user", content: prompt },
        ],
        temperature: AI_GENERATION.temperature,
        max_tokens: AI_GENERATION.maxTokens,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      if (response.status === 429) {
        throw new Error(`429 Rate limit — retry shortly`);
      }
      throw new Error(`OpenRouter ${response.status}: ${errText.slice(0, 180)}`);
    }

    const data = await response.json();
    const content = extractMessageContent(data);
    if (!content.trim()) throw new Error("Empty AI response");
    return content;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("AI request timed out — try fewer questions");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

function extractMessageContent(data: {
  choices?: { message?: { content?: string | { type: string; text?: string }[] } }[];
}): string {
  const content = data.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((p) => p.text ?? "").join("");
  }
  return "";
}

function parseAndValidateQuestions(content: string): AIGeneratedQuestion[] {
  const raw = parseJsonArray<unknown>(content);
  const results: AIGeneratedQuestion[] = [];

  for (const item of raw) {
    try {
      const q = normalizeQuestion(item);
      if (scoreQuestionQuality(q) >= 0.6) results.push(q);
    } catch {
      continue;
    }
  }

  if (results.length === 0) {
    throw new Error("No questions passed quality validation");
  }
  return results;
}

function normalizeQuestion(q: unknown): AIGeneratedQuestion {
  if (!q || typeof q !== "object") throw new Error("Invalid entry");

  const item = q as Record<string, unknown>;
  const text = String(item.text ?? item.question ?? "").trim();
  let options = item.options ?? item.choices;

  if (!text || text.length < 12) throw new Error("Question text too short");

  if (Array.isArray(options)) {
    options = options.map((o) =>
      typeof o === "string" ? o.trim() : String((o as { text?: string }).text ?? o).trim()
    );
  } else {
    throw new Error("Missing options");
  }

  const opts = options as string[];
  if (opts.length !== 4 || opts.some((o) => !o || o.length < 1)) {
    throw new Error("Must have 4 non-empty options");
  }

  const correctAnswer = parseCorrectAnswer(item.correctAnswer ?? item.correct ?? item.answer);
  const uniqueOpts = new Set(opts.map((o) => o.toLowerCase()));
  if (uniqueOpts.size < 4) throw new Error("Options must be distinct");

  return {
    text: normalizeScientificContent(text),
    options: opts.map((o) => normalizeScientificContent(o)),
    correctAnswer,
    explanation: normalizeScientificContent(
      flattenExplanation(item.explanation ?? item.solution)
    ),
    difficulty: (["easy", "medium", "hard"].includes(String(item.difficulty))
      ? item.difficulty
      : "medium") as Difficulty,
    topic: String(item.topic ?? item.chapter ?? "General").trim(),
    questionType: String(item.questionType ?? "conceptual"),
    ncertRef: item.ncertRef ? String(item.ncertRef) : undefined,
    solvingTimeSeconds: Number(item.solvingTimeSeconds) || undefined,
  };
}

function scoreQuestionQuality(q: AIGeneratedQuestion): number {
  let score = 0;
  if (q.text.length >= 20) score += 0.25;
  if (q.explanation.length >= 40) score += 0.35;
  if (q.options.every((o) => o.length >= 2)) score += 0.2;
  if (q.topic && q.topic !== "General") score += 0.1;
  if (q.options[q.correctAnswer]?.length > 0) score += 0.1;
  return score;
}

function dedupeQuestions(questions: AIGeneratedQuestion[]): AIGeneratedQuestion[] {
  const seen = new Set<string>();
  return questions.filter((q) => {
    const key = q.text.toLowerCase().replace(/\s+/g, " ").slice(0, 80);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function parseCorrectAnswer(value: unknown): number {
  if (typeof value === "number" && value >= 0 && value <= 3) return Math.floor(value);
  if (typeof value === "string") {
    const letter = value.trim().toUpperCase();
    if (/^[A-D]$/.test(letter)) return letter.charCodeAt(0) - 65;
    const num = parseInt(letter, 10);
    if (!Number.isNaN(num) && num >= 0 && num <= 3) return num;
  }
  throw new Error(`Invalid correctAnswer: ${String(value)}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
