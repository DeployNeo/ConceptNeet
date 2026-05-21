"use client";

import Link from "next/link";
import { Calendar, Play } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getDailyChallengeLabel } from "@/lib/daily-challenge";
import { buildTestStartUrl } from "@/lib/test-url";

export function DailyChallengeCard() {
  return (
    <Card className="glass border-primary/30">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calendar className="h-5 w-5 text-primary" />
          Daily Challenge
        </CardTitle>
        <CardDescription>{getDailyChallengeLabel()} · 10 fresh MCQs each attempt</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="gradient" className="w-full" asChild>
          <Link href={buildTestStartUrl("revision", { daily: true })}>
            <Play className="h-4 w-4 mr-2" />
            Start Today&apos;s Challenge
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
