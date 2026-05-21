import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminCreateUploadedTest } from "@/lib/firestore-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";
import type { ParsedOMRQuestion } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const body = await request.json();
  const {
    title,
    fileName,
    fileType,
    fileUrl,
    storagePath,
    questions,
    answerKey,
    durationMinutes,
    questionCount,
  } = body as {
    title: string;
    fileName: string;
    fileType: "pdf" | "docx";
    fileUrl?: string;
    storagePath?: string;
    questions: ParsedOMRQuestion[];
    answerKey?: number[];
    durationMinutes: number;
    questionCount?: number;
  };

  try {
    const testId = await adminCreateUploadedTest(auth.uid, {
      title,
      fileName,
      fileType,
      fileUrl,
      storagePath,
      questions,
      answerKey,
      durationMinutes,
      questionCount: questionCount ?? questions.length,
    });
    return NextResponse.json({ testId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create uploaded test";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
