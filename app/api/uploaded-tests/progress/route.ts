import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import {
  adminMarkUploadedTestCompleted,
  adminSaveUploadedTestProgress,
} from "@/lib/firestore-admin";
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
  const { testId, answers, currentIndex, timeRemainingSeconds, complete } = body as {
    testId: string;
    answers?: AnswerRecord[];
    currentIndex?: number;
    timeRemainingSeconds?: number;
    complete?: boolean;
  };

  try {
    if (complete) {
      await adminMarkUploadedTestCompleted(auth.uid, testId);
    } else if (
      answers !== undefined &&
      currentIndex !== undefined &&
      timeRemainingSeconds !== undefined
    ) {
      await adminSaveUploadedTestProgress(
        auth.uid,
        testId,
        answers,
        currentIndex,
        timeRemainingSeconds
      );
    } else {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save progress";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
