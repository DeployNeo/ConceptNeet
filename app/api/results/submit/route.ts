import { NextRequest, NextResponse } from "next/server";
import {
  computeNEETResult,
  validateSubmissionPayload,
} from "@/lib/result-engine";
import type { AnswerRecord, Question, TestType } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const questions = body.questions as Question[];
    const answers = body.answers as AnswerRecord[];
    const type = body.type as TestType;
    const durationSeconds = Number(body.durationSeconds) || 0;

    const validationError = validateSubmissionPayload(questions, answers);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const computed = computeNEETResult(questions, answers, durationSeconds, type);

    return NextResponse.json({
      validated: true,
      ...computed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Validation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
