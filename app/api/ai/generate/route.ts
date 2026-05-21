import { NextRequest, NextResponse } from "next/server";
import { generateNEETQuestions } from "@/services/ai";
import { isOpenRouterConfigured } from "@/lib/env";
import { AI_MODEL_CHAIN } from "@/lib/ai-config";
import type { Difficulty, Subject } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const VALID_SUBJECTS: Subject[] = ["Physics", "Chemistry", "Biology"];
const VALID_DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export async function POST(request: NextRequest) {
  if (!isOpenRouterConfigured()) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not configured on the server" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const subject = body.subject as Subject;
    const count = Math.min(Math.max(Number(body.count) || 5, 1), 10);
    const difficulty = VALID_DIFFICULTIES.includes(body.difficulty)
      ? (body.difficulty as Difficulty)
      : "medium";
    const topic = typeof body.topic === "string" ? body.topic.slice(0, 120) : undefined;

    if (!VALID_SUBJECTS.includes(subject)) {
      return NextResponse.json({ error: "Invalid subject" }, { status: 400 });
    }

    const questions = await generateNEETQuestions(subject, count, difficulty, topic);
    return NextResponse.json({
      questions,
      count: questions.length,
      model: AI_MODEL_CHAIN[0],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed";
    const status = message.includes("429") ? 429 : message.includes("timeout") ? 504 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
