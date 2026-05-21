import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminSaveTestResult } from "@/lib/firestore-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";
import type { TestResult } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const body = await request.json();
  const result = body as Omit<TestResult, "id">;

  try {
    const resultId = await adminSaveTestResult(auth.uid, result);
    return NextResponse.json({ resultId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save result";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
