import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminCreateTestSession } from "@/lib/firestore-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";
import type { TestSession } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const body = await request.json();
  const session = body as Omit<TestSession, "id" | "startedAt" | "questions">;

  try {
    const testId = await adminCreateTestSession(auth.uid, session);
    return NextResponse.json({ testId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create test";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
