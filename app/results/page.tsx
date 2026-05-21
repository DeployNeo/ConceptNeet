"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Trophy } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/store/authStore";
import { getUserResults } from "@/services/firestore";
import { getLocalResults } from "@/services/analytics";
import type { TestResult } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { formatResultDate } from "@/lib/utils";

function ResultsListContent() {
  const { user } = useAuthStore();
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      let cloud: TestResult[] = [];
      if (user) {
        try {
          cloud = await getUserResults(user.uid);
        } catch {
          cloud = [];
        }
      }
      const local = getLocalResults();
      if (cloud.length > 0) {
        setResults(cloud);
      } else {
        setResults(
          local.map((r) => ({
            id: r.id,
            userId: user?.uid || "local",
            testId: r.id,
            type: r.type,
            score: r.score,
            maxScore: 0,
            accuracy: r.accuracy,
            percentage: r.accuracy,
            correct: 0,
            wrong: 0,
            unanswered: 0,
            subjectBreakdown: [],
            weakTopics: [],
            answers: [],
            completedAt: new Date(r.completedAt),
            durationSeconds: 0,
          }))
        );
      }
      setLoading(false);
    }
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Previous Results</h1>
      {results.length === 0 ? (
        <Card className="glass text-center p-12">
          <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No tests completed yet.</p>
          <Link href="/dashboard" className="text-primary hover:underline mt-2 inline-block">
            Start your first test
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {results.map((r, i) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link href={`/results/${r.id}`}>
                <Card className="hover:border-primary/40 transition-colors cursor-pointer">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{r.type}</Badge>
                        {r.subject && <Badge variant="secondary">{r.subject}</Badge>}
                      </div>
                      <p className="font-bold text-lg mt-1">Score: {r.score}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatResultDate(r.completedAt)} · {r.accuracy}% accuracy
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ResultsListPage() {
  return (
    <ProtectedRoute>
      <ResultsListContent />
    </ProtectedRoute>
  );
}
