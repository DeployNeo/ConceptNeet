"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ResultsView } from "@/components/results/results-view";
import { Button } from "@/components/ui/button";
import { getResultById } from "@/services/firestore";
import { getLocalFullResultById, getLocalResults } from "@/services/analytics";
import type { TestResult } from "@/types";

function ResultDetailContent({ id }: { id: string }) {
  const [result, setResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const cloud = await getResultById(id);
      if (cloud) {
        setResult(cloud);
        setLoading(false);
        return;
      }

      const localFull = getLocalFullResultById(id);
      if (localFull) {
        setResult(localFull);
      } else {
        const local = getLocalResults().find((r) => r.id === id);
        if (local) {
          setResult({
            id: local.id,
            userId: "local",
            testId: local.id,
            type: local.type,
            score: local.score,
            maxScore: local.score + 20,
            accuracy: local.accuracy,
            percentage: local.accuracy,
            correct: 0,
            wrong: 0,
            unanswered: 0,
            subjectBreakdown: [],
            weakTopics: [],
            answers: [],
            completedAt: new Date(local.completedAt),
            durationSeconds: 0,
          });
        }
      }
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Result not found</p>
        <Button variant="link" asChild className="mt-4">
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Button variant="ghost" asChild className="mb-6">
        <Link href="/dashboard">
          <ArrowLeft className="h-4 w-4 mr-2" /> Dashboard
        </Link>
      </Button>
      <ResultsView result={result} />
      <div className="mt-8 flex gap-4 justify-center">
        <Button variant="gradient" asChild>
          <Link href="/dashboard">Take Another Test</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/results">All Results</Link>
        </Button>
      </div>
    </div>
  );
}

export default function ResultDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <ProtectedRoute>
      <ResultDetailContent id={id} />
    </ProtectedRoute>
  );
}
