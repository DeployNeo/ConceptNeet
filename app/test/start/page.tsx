"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { useAuthStore } from "@/store/authStore";
import { useTestStore } from "@/store/testStore";
import { prepareTest, type TestStartMode } from "@/lib/start-test";
import type { Subject, TestType } from "@/types";
import { isOpenRouterConfigured } from "@/lib/env";

function TestStartContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, initialized } = useAuthStore();
  const { initTest } = useTestStore();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("Preparing your test...");
  const startedKeyRef = useRef("");

  useEffect(() => {
    if (!initialized || !user?.uid) return;

    const startKey = searchParams.toString();
    if (startedKeyRef.current === startKey) return;
    startedKeyRef.current = startKey;

    const type = (searchParams.get("type") || "revision") as TestType;
    const subject = searchParams.get("subject") as Subject | null;
    const mode: TestStartMode = searchParams.get("daily") === "1"
      ? "daily"
      : searchParams.get("rapid") === "1"
        ? "rapid"
        : "default";
    const nonce = searchParams.get("nonce") ?? undefined;

    if (type === "subject" && !subject) {
      setError("Subject is required for subject tests");
      return;
    }

    let cancelled = false;

    async function start() {
      try {
        if (isOpenRouterConfigured()) {
          setStatus(
            mode === "rapid"
              ? "Generating 10 fresh Rapid Fire questions…"
              : mode === "daily"
                ? "Generating today's unique challenge…"
                : type === "full"
                  ? "Generating 45 fresh NEET questions (30–90s)…"
                  : "Generating fresh questions…"
          );
        }

        const { testId, questions, durationMinutes, questionSource } =
          await prepareTest(type, user?.uid, subject || undefined, undefined, mode, nonce);

        if (cancelled) return;

        if (questionSource === "ai") {
          setStatus("Questions ready — starting exam…");
        }

        const testVariant =
          mode === "daily" ? "daily" : mode === "rapid" ? "rapid" : "standard";

        initTest({
          testId,
          type,
          subject: subject || undefined,
          questions,
          durationMinutes,
          testVariant,
        });
        router.replace("/test/exam");
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to start test");
        }
      }
    }

    start();
    return () => {
      cancelled = true;
    };
  }, [searchParams, user, initialized, initTest, router]);

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-center">
        <p className="text-destructive">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      {isOpenRouterConfigured() && (
        <Sparkles className="h-5 w-5 text-primary/60 -mt-8 ml-12" />
      )}
      <p className="text-muted-foreground max-w-md">{status}</p>
    </div>
  );
}

export default function TestStartPage() {
  return (
    <ProtectedRoute>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        }
      >
        <TestStartContent />
      </Suspense>
    </ProtectedRoute>
  );
}
