import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminListUploadedTests } from "@/lib/firestore-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const max = Number(request.nextUrl.searchParams.get("max") || "10");

  try {
    const tests = await adminListUploadedTests(auth.uid, max);
    return NextResponse.json({ tests });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list uploaded tests";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
