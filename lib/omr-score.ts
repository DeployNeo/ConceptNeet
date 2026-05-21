import type { Question } from "@/types";

export function applyAnswerKeyToQuestions(
  questions: Question[],
  answerKey: number[]
): Question[] {
  return questions.map((q, i) => ({
    ...q,
    correctAnswer: answerKey[i] ?? q.correctAnswer,
  }));
}
