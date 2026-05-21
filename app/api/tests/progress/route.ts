import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminSaveTestProgress } from "@/lib/firestore-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";
import type { AnswerRecord } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const body = await request.json();
  const { testId, answers, currentIndex, timeRemainingSeconds } = body as {
    testId: string;
    answers: AnswerRecord[];
    currentIndex: number;
    timeRemainingSeconds?: number;
  };

  try {
    await adminSaveTestProgress(
      auth.uid,
      testId,
      answers,
      currentIndex,
      timeRemainingSeconds
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save progress";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
