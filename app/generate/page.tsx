"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, Loader2, Play, ChevronDown, ChevronUp } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { BookmarkButton } from "@/components/features/bookmark-button";
import { ScientificText } from "@/components/ui/scientific-text";
import { useAuthStore } from "@/store/authStore";
import { useTestStore } from "@/store/testStore";
import { useRouter } from "next/navigation";
import { saveQuestions } from "@/services/firestore";
import { prepareTest } from "@/lib/start-test";
import { isFirebaseConfigured } from "@/firebase/config";
import type { Difficulty, Question, Subject } from "@/types";
import { useToast } from "@/hooks/use-toast";

function GenerateContent() {
  const [subject, setSubject] = useState<Subject>("Physics");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [count, setCount] = useState("5");
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { user } = useAuthStore();
  const { initTest } = useTestStore();
  const router = useRouter();
  const { toast } = useToast();

  const handleGenerate = async () => {
    setLoading(true);
    setQuestions([]);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          count: Number(count),
          difficulty,
          topic: topic.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      let generated: Question[] = data.questions;
      if (user && isFirebaseConfigured()) {
        try {
          generated = await saveQuestions(data.questions, user.uid);
        } catch {
          toast({ title: "Saved locally", description: "Cloud save failed" });
        }
      }
      setQuestions(generated);
      setModelUsed(data.model ?? null);
      toast({ title: "Success", description: `${generated.length} NEET-level questions ready` });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to generate",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStartTest = async () => {
    if (questions.length === 0) return;
    try {
      const { testId, durationMinutes } = await prepareTest(
        "revision",
        user?.uid,
        subject,
        questions
      );
      initTest({
        testId,
        type: "revision",
        subject,
        questions,
        durationMinutes,
        testVariant: "standard",
      });
      router.push("/test/exam");
    } catch (err) {
      toast({
        title: "Could not start test",
        description: err instanceof Error ? err.message : "Sign in and retry",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Sparkles className="h-8 w-8 text-primary" />
          AI Question Generator
        </h1>
        <p className="text-muted-foreground mt-2">
          Examiner-grade NEET MCQs · Gemini 2.0 / Claude 3.5 / GPT-4o
        </p>
      </motion.div>

      <Card className="mt-8 glass">
        <CardHeader>
          <CardTitle>Configure Generation</CardTitle>
          <CardDescription>Select subject, difficulty, and count</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={(v) => setSubject(v as Subject)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Physics">Physics</SelectItem>
                  <SelectItem value="Chemistry">Chemistry</SelectItem>
                  <SelectItem value="Biology">Biology</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Count</Label>
              <Select value={count} onValueChange={setCount}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[3, 5, 7, 10].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} questions
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Chapter / Topic (optional)</Label>
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Thermodynamics, Genetics..."
            />
          </div>
          <Button
            variant="gradient"
            className="w-full"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            {loading ? "Generating (30–90s)..." : "Generate Questions"}
          </Button>
        </CardContent>
      </Card>

      {questions.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-8 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold">Generated ({questions.length})</h2>
              {modelUsed && <p className="text-xs text-muted-foreground">Model: {modelUsed}</p>}
            </div>
            <Button variant="gradient" onClick={handleStartTest}>
              <Play className="h-4 w-4 mr-2" /> Start Test with These
            </Button>
          </div>
          {questions.map((q, i) => (
            <Card key={q.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-2 mb-2">
                  <span className="font-bold text-primary">Q{i + 1}.</span>
                  <ScientificText content={q.text} className="flex-1" as="div" />
                  <BookmarkButton question={q} />
                  <Badge variant="outline">{q.difficulty}</Badge>
                </div>
                <ul className="text-sm text-muted-foreground space-y-1 ml-6">
                  {q.options.map((opt, j) => (
                    <li
                      key={j}
                      className={j === q.correctAnswer ? "text-emerald-400 font-medium" : ""}
                    >
                      <span className="inline-flex flex-wrap items-baseline gap-1">
                        {String.fromCharCode(65 + j)}.
                        <ScientificText content={opt} className="inline" />
                      </span>
                      {j === q.correctAnswer && " ✓"}
                    </li>
                  ))}
                </ul>
                {q.topic && (
                  <Badge variant="secondary" className="mt-2">
                    {q.topic}
                  </Badge>
                )}
                <button
                  type="button"
                  className="mt-3 flex items-center gap-1 text-sm text-primary"
                  onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
                >
                  {expandedId === q.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  Explanation
                </button>
                {expandedId === q.id && (
                  <div className="mt-2 text-sm rounded-lg bg-muted/50 p-3">
                    <ScientificText content={q.explanation} as="div" />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </motion.div>
      )}

      <p className="text-center text-sm text-muted-foreground mt-8">
        <Link href="/dashboard" className="text-primary hover:underline">
          ← Back to Dashboard
        </Link>
      </p>
    </div>
  );
}

export default function GeneratePage() {
  return (
    <ProtectedRoute>
      <GenerateContent />
    </ProtectedRoute>
  );
}
