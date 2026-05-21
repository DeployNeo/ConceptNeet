"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Clock,
  Send,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { QuestionPalette } from "@/components/test/question-palette";
import { useTestStore } from "@/store/testStore";
import { useTestTimer, useTestAutoSave } from "@/hooks/useTest";
import { formatTime, cn } from "@/lib/utils";
import { recordLocalQuestionActivity } from "@/lib/daily-activity";
import { computeNEETResult } from "@/lib/result-engine";
import { saveTestResult } from "@/services/firestore";
import { saveLocalFullResult } from "@/services/analytics";
import { useAuthStore } from "@/store/authStore";
import { isFirebaseConfigured } from "@/firebase/config";
import { useToast } from "@/hooks/use-toast";
import { markQuestionsAsUsed } from "@/lib/question-picker";
import { ScientificText } from "@/components/ui/scientific-text";

export function ExamInterface() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuthStore();
  const [showSubmit, setShowSubmit] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const {
    questions,
    answers,
    currentIndex,
    type,
    subject,
    testId,
    timeRemainingSeconds,
    durationMinutes,
    startedAt,
    setAnswer,
    toggleMark,
    setCurrentIndex,
    getQuestionStatus,
    submitTest,
    resetTest,
  } = useTestStore();

  const { isTimeUp } = useTestTimer();
  useTestAutoSave();

  const currentQuestion = questions[currentIndex];
  const currentAnswer = answers[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  const handleSubmit = useCallback(async () => {
    if (submitting || submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setShowSubmit(false);
    submitTest();

    const durationSeconds = startedAt
      ? Math.floor((Date.now() - startedAt) / 1000)
      : durationMinutes * 60;

    let computed = computeNEETResult(questions, answers, durationSeconds, type!);

    try {
      const validateRes = await fetch("/api/results/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions, answers, type: type!, durationSeconds }),
      });
      if (validateRes.ok) {
        computed = { ...computed, ...(await validateRes.json()) };
      }
    } catch {
      // client computation is authoritative fallback
    }

    recordLocalQuestionActivity({
      total: computed.correct + computed.wrong + computed.unanswered,
      attempted: computed.correct + computed.wrong,
      correct: computed.correct,
      wrong: computed.wrong,
    });

    let resultId = `local-${Date.now()}`;

    if (user && isFirebaseConfigured()) {
      try {
        resultId = await saveTestResult({
          userId: user.uid,
          testId: testId || "local",
          type: type!,
          subject,
          score: computed.score,
          maxScore: computed.maxScore,
          accuracy: computed.accuracy,
          percentage: computed.percentage,
          correct: computed.correct,
          wrong: computed.wrong,
          unanswered: computed.unanswered,
          subjectBreakdown: computed.subjectBreakdown,
          subjectScores: computed.subjectScores,
          weakTopics: computed.weakTopics,
          answers,
          completedAt: new Date(),
          durationSeconds,
          timeEfficiency: computed.timeEfficiency,
          rankPercentile: computed.rankPercentile,
        });
        toast({ title: "Test submitted", description: "Results synced to cloud" });
      } catch (err) {
        toast({
          title: "Cloud save failed",
          description: err instanceof Error ? err.message : "Saved locally",
          variant: "destructive",
        });
      }
    }

    const { testVariant } = useTestStore.getState();
    markQuestionsAsUsed(questions, testVariant);

    saveLocalFullResult({
      id: resultId,
      userId: user?.uid || "local",
      testId: testId || "local",
      type: type!,
      subject,
      score: computed.score,
      maxScore: computed.maxScore,
      accuracy: computed.accuracy,
      percentage: computed.percentage,
      correct: computed.correct,
      wrong: computed.wrong,
      unanswered: computed.unanswered,
      subjectBreakdown: computed.subjectBreakdown,
      subjectScores: computed.subjectScores,
      weakTopics: computed.weakTopics,
      answers,
      completedAt: new Date().toISOString(),
      durationSeconds,
      timeEfficiency: computed.timeEfficiency,
      rankPercentile: computed.rankPercentile,
    });

    router.push(`/results/${resultId}`);
    setTimeout(() => resetTest(), 100);
  }, [
    submitting,
    submitTest,
    questions,
    answers,
    startedAt,
    durationMinutes,
    user,
    testId,
    type,
    subject,
    toast,
    resetTest,
    router,
  ]);

  useEffect(() => {
    if (isTimeUp && !submitting) {
      handleSubmit();
    }
  }, [isTimeUp, submitting, handleSubmit]);

  if (!currentQuestion) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No active test session</p>
      </div>
    );
  }

  const optionLabels = ["A", "B", "C", "D"];

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-30 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Badge variant="outline">{currentQuestion.subject}</Badge>
            <span className="text-sm text-muted-foreground hidden sm:inline">
              Q {currentIndex + 1} / {questions.length}
            </span>
          </div>
          <div
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-sm font-bold",
              timeRemainingSeconds < 300
                ? "bg-red-500/20 text-red-400"
                : "bg-primary/10 text-primary"
            )}
          >
            <Clock className="h-4 w-4" />
            {formatTime(timeRemainingSeconds)}
          </div>
          <Button variant="gradient" size="sm" onClick={() => setShowSubmit(true)}>
            <Send className="h-4 w-4 mr-1" /> Submit
          </Button>
        </div>
        <Progress value={progress} className="h-1 rounded-none" />
      </div>

      <div className="container mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <CardContent className="p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentIndex}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <h2 className="text-lg font-medium leading-relaxed flex-1 min-w-0">
                      <span className="text-primary font-bold mr-2">Q{currentIndex + 1}.</span>
                      <ScientificText content={currentQuestion.text} />
                    </h2>
                    <Button
                      variant={currentAnswer?.isMarked ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleMark(currentQuestion.id)}
                      className="shrink-0 ml-2"
                    >
                      <Flag className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-3 mt-6">
                    {currentQuestion.options.map((option, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAnswer(currentQuestion.id, idx)}
                        className={cn(
                          "w-full flex items-start gap-3 p-4 rounded-xl border text-left transition-all hover:border-primary/50",
                          currentAnswer?.selectedOption === idx
                            ? "border-primary bg-primary/10 shadow-sm"
                            : "border-border/50 bg-card/40"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold",
                            currentAnswer?.selectedOption === idx
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          )}
                        >
                          {optionLabels[idx]}
                        </span>
                        <ScientificText content={option} className="pt-1 flex-1" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>
            <Button
              className="lg:hidden"
              variant="outline"
              size="icon"
              onClick={() => setShowPalette(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                setCurrentIndex(Math.min(questions.length - 1, currentIndex + 1))
              }
              disabled={currentIndex === questions.length - 1}
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>

        <div className="hidden lg:block">
          <Card className="sticky top-24">
            <CardContent className="p-4">
              <QuestionPalette
                total={questions.length}
                currentIndex={currentIndex}
                getStatus={getQuestionStatus}
                onSelect={setCurrentIndex}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={showPalette} onOpenChange={setShowPalette}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Question Palette</DialogTitle>
          </DialogHeader>
          <QuestionPalette
            total={questions.length}
            currentIndex={currentIndex}
            getStatus={getQuestionStatus}
            onSelect={(i) => {
              setCurrentIndex(i);
              setShowPalette(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showSubmit} onOpenChange={setShowSubmit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Test?</DialogTitle>
            <DialogDescription>
              You have answered{" "}
              {answers.filter((a) => a.selectedOption !== null).length} of{" "}
              {questions.length} questions. NEET marking: +4 correct, -1 wrong, 0 skipped.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setShowSubmit(false)}>
              Continue Test
            </Button>
            <Button variant="gradient" onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Test"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
