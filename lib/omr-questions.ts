import type { ParsedOMRQuestion } from "@/types";
import type { Question } from "@/types";

const OMR_OPTIONS = ["A", "B", "C", "D"];

/** Placeholder OMR slots — no PDF text extraction. */
export function buildOmrSlots(count: number): ParsedOMRQuestion[] {
  const n = Math.min(300, Math.max(1, Math.floor(count)));
  return Array.from({ length: n }, (_, i) => {
    const number = i + 1;
    return {
      id: `omr-q-${number}`,
      number,
      text: `Question ${number}`,
      options: [...OMR_OPTIONS],
    };
  });
}

export function buildOmrExamQuestions(count: number): Question[] {
  return buildOmrSlots(count).map((p) => ({
    id: p.id,
    subject: "Physics" as const,
    text: `Q${p.number}`,
    options: [...OMR_OPTIONS],
    correctAnswer: 0,
    explanation: "",
    difficulty: "medium" as const,
    source: "pdf" as const,
    questionNumber: p.number,
    topic: "OMR paper",
  }));
}

export function resolveOmrQuestionCount(uploaded: {
  questionCount?: number;
  questions?: ParsedOMRQuestion[];
}): number {
  const fromField = uploaded.questionCount ?? 0;
  const fromList = uploaded.questions?.length ?? 0;
  if (fromField > 0) return fromField;
  if (fromList > 0) return fromList;
  return 0;
}
