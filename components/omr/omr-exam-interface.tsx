"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PdfViewer } from "@/components/omr/pdf-viewer";
import { OmrPanel } from "@/components/omr/omr-panel";
import { AnswerKeyDialog } from "@/components/omr/answer-key-dialog";
import { useTestStore } from "@/store/testStore";
import { useTestTimer, useTestAutoSave } from "@/hooks/useTest";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/hooks/use-toast";
import { recordLocalQuestionActivity } from "@/lib/daily-activity";
import { computeNEETResult } from "@/lib/result-engine";
import { applyAnswerKeyToQuestions } from "@/lib/omr-score";
import { saveTestResult } from "@/services/firestore";
import { saveLocalFullResult } from "@/services/analytics";
import {
  markUploadedTestCompleted,
  saveUploadedTestAnswerKey,
} from "@/services/uploaded-tests";
import { isFirebaseConfigured } from "@/firebase/config";

export function OmrExamInterface() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuthStore();
  const [showSubmit, setShowSubmit] = useState(false);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [scoring, setScoring] = useState(false);
  const submitLockRef = useRef(false);

  const {
    questions,
    answers,
    currentIndex,
    testId,
    pdfUrl,
    pdfFileName,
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

  useTestTimer();
  useTestAutoSave();

  const currentAnswer = answers[currentIndex];
  const answeredCount = answers.filter((a) => a.selectedOption !== null).length;
  const unansweredCount = questions.length - answeredCount;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showAnswerKey || showSubmit) return;
      const q = questions[currentIndex];
      if (!q) return;
      if (e.key >= "1" && e.key <= "4") {
        setAnswer(q.id, parseInt(e.key, 10) - 1);
      }
      if (e.key === "ArrowRight" && currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1);
      }
      if (e.key === "ArrowLeft" && currentIndex > 0) {
        setCurrentIndex(currentIndex - 1);
      }
      if (e.key === "m" || e.key === "M") {
        toggleMark(q.id);
      }
      if (e.key === "a" || e.key === "A") setAnswer(q.id, 0);
      if (e.key === "b" || e.key === "B") setAnswer(q.id, 1);
      if (e.key === "c" || e.key === "C") setAnswer(q.id, 2);
      if (e.key === "d" || e.key === "D") setAnswer(q.id, 3);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    currentIndex,
    questions,
    setAnswer,
    setCurrentIndex,
    toggleMark,
    showAnswerKey,
    showSubmit,
  ]);

  const proceedToAnswerKey = useCallback(() => {
    setShowSubmit(false);
    submitTest();
    setShowAnswerKey(true);
    toast({
      title: "Responses saved",
      description: "Now add your answer key to calculate your score.",
    });
  }, [submitTest, toast]);

  const handleScoreWithKey = useCallback(
    async (answerKey: number[]) => {
      if (!testId || scoring) return;
      setScoring(true);

      const durationSeconds = startedAt
        ? Math.floor((Date.now() - startedAt) / 1000)
        : durationMinutes * 60;

      const scoredQuestions = applyAnswerKeyToQuestions(questions, answerKey);
      const result = computeNEETResult(scoredQuestions, answers, durationSeconds, "omr");

      try {
        await saveUploadedTestAnswerKey(testId, answerKey);
        await markUploadedTestCompleted(testId);

        recordLocalQuestionActivity({
          total: result.correct + result.wrong + result.unanswered,
          attempted: result.correct + result.wrong,
          correct: result.correct,
          wrong: result.wrong,
        });

        let resultId = `local-omr-${Date.now()}`;

        if (user && isFirebaseConfigured()) {
          try {
            resultId = await saveTestResult({
              userId: user.uid,
              testId,
              type: "omr",
              score: result.score,
              maxScore: result.maxScore,
              accuracy: result.accuracy,
              percentage: result.percentage,
              correct: result.correct,
              wrong: result.wrong,
              unanswered: result.unanswered,
              subjectBreakdown: result.subjectBreakdown,
              subjectScores: result.subjectScores,
              weakTopics: result.weakTopics,
              answers,
              completedAt: new Date(),
              durationSeconds,
              timeEfficiency: result.timeEfficiency,
              rankPercentile: result.rankPercentile,
            });
          } catch (err) {
            toast({
              title: "Cloud save failed",
              description: err instanceof Error ? err.message : "Saved locally",
              variant: "destructive",
            });
          }
        }

        saveLocalFullResult({
          id: resultId,
          userId: user?.uid ?? "local",
          testId,
          type: "omr",
          score: result.score,
          maxScore: result.maxScore,
          accuracy: result.accuracy,
          percentage: result.percentage,
          correct: result.correct,
          wrong: result.wrong,
          unanswered: result.unanswered,
          subjectBreakdown: result.subjectBreakdown,
          subjectScores: result.subjectScores,
          weakTopics: result.weakTopics,
          answers,
          completedAt: new Date().toISOString(),
          durationSeconds,
          timeEfficiency: result.timeEfficiency,
          rankPercentile: result.rankPercentile,
        });

        setShowAnswerKey(false);
        resetTest();
        router.push(`/results/${resultId}`);
      } catch (e) {
        toast({
          title: "Scoring failed",
          description: e instanceof Error ? e.message : "Try again",
          variant: "destructive",
        });
        setScoring(false);
      }
    },
    [
      testId,
      scoring,
      startedAt,
      durationMinutes,
      questions,
      answers,
      user,
      toast,
      resetTest,
      router,
    ]
  );

  const cancelAnswerKey = () => {
    setShowAnswerKey(false);
    submitLockRef.current = false;
    toast({
      title: "Answer key skipped",
      description: "Responses were saved locally. Add a key later from upload history.",
    });
    resetTest();
    router.push("/dashboard");
  };

  if (!pdfUrl || questions.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">No OMR session loaded.</p>
        <Button asChild className="mt-4">
          <Link href="/upload">Upload a PDF</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/40 bg-background/60 backdrop-blur">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4 mr-1" /> Dashboard
          </Link>
        </Button>
        <span className="text-sm font-medium truncate max-w-[40%]">
          {pdfFileName || "OMR Exam"}
        </span>
        <Badge variant="outline" className="text-xs">
          {answeredCount}/{questions.length} marked
        </Badge>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-2 p-2 min-h-0">
        <div className="min-h-[40vh] lg:min-h-0 h-full">
          <PdfViewer
            url={pdfUrl}
            currentQuestion={currentIndex + 1}
            className="h-full"
          />
        </div>

        <div className="min-h-[40vh] lg:min-h-0 h-full">
          <OmrPanel
            total={questions.length}
            currentIndex={currentIndex}
            selectedOption={currentAnswer?.selectedOption ?? null}
            isMarked={currentAnswer?.isMarked ?? false}
            timeRemainingSeconds={timeRemainingSeconds}
            getStatus={getQuestionStatus}
            onSelect={(opt) => setAnswer(questions[currentIndex].id, opt)}
            onToggleMark={() => toggleMark(questions[currentIndex].id)}
            onJump={setCurrentIndex}
            onPrev={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
            onNext={() =>
              setCurrentIndex(Math.min(questions.length - 1, currentIndex + 1))
            }
            onSubmit={() => setShowSubmit(true)}
            saveHint="Auto-saves every few seconds"
          />
        </div>
      </div>

      <Dialog open={showSubmit} onOpenChange={setShowSubmit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Finish OMR & add answer key?</DialogTitle>
            <DialogDescription>
              {unansweredCount > 0
                ? `${unansweredCount} question(s) still blank. You can submit anyway, then enter the official answer key to score.`
                : "All questions marked. Next step: enter the answer key for accurate results."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end mt-4">
            <Button variant="outline" onClick={() => setShowSubmit(false)}>
              Continue exam
            </Button>
            <Button
              variant="gradient"
              onClick={() => {
                if (submitLockRef.current) return;
                submitLockRef.current = true;
                proceedToAnswerKey();
              }}
            >
              Save & enter answer key
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AnswerKeyDialog
        open={showAnswerKey}
        questionCount={questions.length}
        onConfirm={handleScoreWithKey}
        onCancel={cancelAnswerKey}
        loading={scoring}
      />
    </div>
  );
}
