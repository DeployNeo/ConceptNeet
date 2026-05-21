import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured } from "@/lib/firebase-admin";
import { adminEnsureUserProfile } from "@/lib/firestore-admin";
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

  await adminEnsureUserProfile(auth.uid, auth.email, auth.name);
  return NextResponse.json({ ok: true });
}
