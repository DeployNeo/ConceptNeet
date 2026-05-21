import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminGetUploadedTest } from "@/lib/firestore-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const { id } = await context.params;

  try {
    const test = await adminGetUploadedTest(auth.uid, id);
    if (!test) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ test });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load test";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
