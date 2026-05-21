import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured, getAdminDb } from "@/lib/firebase-admin";
import {
  adminUnavailableResponse,
  unauthorizedResponse,
  verifyRequestAuth,
} from "@/lib/verify-auth";
import { FieldValue } from "firebase-admin/firestore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return adminUnavailableResponse();
  const auth = await verifyRequestAuth(request);
  if (!auth) return unauthorizedResponse();

  const body = await request.json();
  const { testId, answerKey } = body as { testId: string; answerKey: number[] };

  if (!testId || !Array.isArray(answerKey)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  try {
    const db = getAdminDb();
    const ref = db.collection("uploaded_tests").doc(testId);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Test not found" }, { status: 404 });
    }
    if (snap.data()?.userId !== auth.uid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await ref.update({
      answerKey,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save answer key";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
