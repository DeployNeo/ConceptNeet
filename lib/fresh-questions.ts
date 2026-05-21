import { SEED_QUESTIONS } from "@/lib/seed-questions";
import { pickQuestions, type TestVariant } from "@/lib/question-picker";
import { getQuestionPlan } from "@/lib/test-question-plan";
import {
  getMixedTopicsForRevision,
  getRotatingTopic,
} from "@/lib/topic-rotation";
import { isOpenRouterConfigured } from "@/lib/env";
import type { Question, Subject, TestType } from "@/types";
import type { TestStartMode } from "@/lib/start-test";
import { getQuestionsForTest } from "@/lib/test-questions";

async function callAIGenerate(
  subject: Subject,
  count: number,
  topic: string
): Promise<Question[]> {
  const res = await fetch("/api/ai/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subject,
      count,
      difficulty: "medium",
      topic: `${topic} — unique questions, no repeats from prior tests`,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "AI generation failed");
  }
  return data.questions as Question[];
}

function dedupeByText(questions: Question[]): Question[] {
  const seen = new Set<string>();
  const out: Question[] = [];
  for (const q of questions) {
    const key = q.text.toLowerCase().replace(/\s+/g, " ").slice(0, 100);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(q);
  }
  return out;
}

function shuffleQuestions(questions: Question[], salt: string): Question[] {
  let s = 0;
  for (let i = 0; i < salt.length; i++) s = (s + salt.charCodeAt(i)) | 0;
  const copy = [...questions];
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) | 0;
    const j = ((s >>> 16) & 0x7fff) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.map((q, idx) => ({
    ...q,
    id: `ai-${q.subject.slice(0, 3).toLowerCase()}-${salt}-${idx}`,
    source: "ai" as const,
  }));
}

async function fetchAIQuestions(
  plan: ReturnType<typeof getQuestionPlan>,
  userId: string | undefined,
  attemptNonce: string
): Promise<Question[]> {
  const topics =
    plan.mixed && plan.total <= 10
      ? getMixedTopicsForRevision(plan.variant, userId, attemptNonce)
      : null;

  const batches = await Promise.all(
    plan.aiBatches.map(async (batch, batchIdx) => {
      const topic =
        topics?.[batch.subject] ??
        getRotatingTopic(
          batch.subject,
          plan.variant,
          userId,
          `${attemptNonce}-b${batchIdx}`
        );
      return callAIGenerate(batch.subject, batch.count, topic);
    })
  );

  const merged = dedupeByText(batches.flat());
  return shuffleQuestions(merged, attemptNonce).slice(0, plan.total);
}

function fetchSeedQuestions(
  type: TestType,
  userId: string | undefined,
  subject: Subject | undefined,
  variant: TestVariant,
  attemptNonce: string,
  total: number
): Question[] {
  if (type === "full") {
    const perSubject = Math.floor(total / 3);
    const remainder = total - perSubject * 3;
    const phys = pickQuestions(SEED_QUESTIONS, perSubject, {
      userId,
      variant,
      subject: "Physics",
      sessionSalt: `${attemptNonce}-phy`,
    });
    const chem = pickQuestions(SEED_QUESTIONS, perSubject, {
      userId,
      variant,
      subject: "Chemistry",
      sessionSalt: `${attemptNonce}-chem`,
    });
    const bio = pickQuestions(SEED_QUESTIONS, perSubject + remainder, {
      userId,
      variant,
      subject: "Biology",
      sessionSalt: `${attemptNonce}-bio`,
    });
    return shuffleQuestions([...phys, ...chem, ...bio], attemptNonce);
  }

  return getQuestionsForTest(type, {
    userId,
    subject: type === "subject" ? subject : undefined,
    variant,
    sessionSalt: attemptNonce,
  }).slice(0, total);
}

export async function fetchFreshQuestions(
  type: TestType,
  mode: TestStartMode,
  userId: string | undefined,
  subject?: Subject,
  attemptNonce?: string
): Promise<{ questions: Question[]; source: "ai" | "seed" }> {
  const nonce =
    attemptNonce ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const plan = getQuestionPlan(type, mode, subject);

  if (typeof window !== "undefined" && isOpenRouterConfigured()) {
    try {
      const ai = await fetchAIQuestions(plan, userId, nonce);
      if (ai.length >= Math.min(plan.total, 5)) {
        if (ai.length < plan.total) {
          const fill = fetchSeedQuestions(
            type,
            userId,
            subject,
            plan.variant,
            `${nonce}-fill`,
            plan.total - ai.length
          );
          return {
            questions: dedupeByText([...ai, ...fill]).slice(0, plan.total),
            source: "ai",
          };
        }
        return { questions: ai.slice(0, plan.total), source: "ai" };
      }
    } catch {
      // fall through to seed
    }
  }

  return {
    questions: fetchSeedQuestions(
      type,
      userId,
      subject,
      plan.variant,
      nonce,
      plan.total
    ),
    source: "seed",
  };
}
