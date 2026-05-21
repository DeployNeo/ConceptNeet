import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminRecordQuestionActivity } from "@/lib/firestore-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const body = await request.json();
  const { total, attempted, correct, wrong } = body as {
    total: number;
    attempted: number;
    correct: number;
    wrong: number;
  };

  try {
    await adminRecordQuestionActivity(auth.uid, {
      total: Number(total) || 0,
      attempted: Number(attempted) || 0,
      correct: Number(correct) || 0,
      wrong: Number(wrong) || 0,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to record activity";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
