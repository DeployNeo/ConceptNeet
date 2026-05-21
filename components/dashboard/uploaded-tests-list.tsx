"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Play } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { listUploadedTests } from "@/services/uploaded-tests";
import type { UploadedTest } from "@/types";

export function UploadedTestsList({ userId }: { userId: string }) {
  const [tests, setTests] = useState<UploadedTest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listUploadedTests(userId, 5)
      .then(setTests)
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading || tests.length === 0) return null;

  return (
    <div className="mb-8">
      <h2 className="text-xl font-semibold mb-4">PDF / OMR Tests</h2>
      <div className="grid gap-3">
        {tests.map((t) => (
          <Card key={t.id} className="glass">
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FileText className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.questionCount} questions · {t.durationMinutes} min
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{t.status}</Badge>
                <Button variant="gradient" size="sm" asChild>
                  <Link href={`/omr/${t.id}`}>
                    <Play className="h-3 w-3 mr-1" />
                    {t.status === "in-progress" ? "Resume" : "Start"}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
