import type { AnswerRecord, Question, Subject, SubjectBreakdown, TestType } from "@/types";

export interface NEETScoreResult {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  unanswered: number;
  accuracy: number;
  percentage: number;
  subjectBreakdown: SubjectBreakdown[];
  weakTopics: string[];
  subjectScores: Record<Subject, number>;
  timeEfficiency: number;
  rankPercentile: number;
}

const MARKS_CORRECT = 4;
const MARKS_WRONG = -1;
const MARKS_SKIPPED = 0;

export function computeNEETResult(
  questions: Question[],
  answers: AnswerRecord[],
  durationSeconds: number,
  type: TestType
): NEETScoreResult {
  if (questions.length === 0) {
    throw new Error("Cannot score an empty test");
  }

  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  for (const q of questions) {
    const answer = answerMap.get(q.id);
    if (!answer || answer.selectedOption === null) {
      unanswered++;
    } else if (answer.selectedOption === q.correctAnswer) {
      correct++;
    } else {
      wrong++;
    }
  }

  const score = correct * MARKS_CORRECT + wrong * MARKS_WRONG + unanswered * MARKS_SKIPPED;
  const maxScore = questions.length * MARKS_CORRECT;
  const attempted = correct + wrong;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  const subjectBreakdown = buildSubjectBreakdown(questions, answerMap);
  const weakTopics = buildWeakTopics(questions, answerMap);
  const subjectScores = buildSubjectScores(subjectBreakdown);

  const expectedSeconds = getExpectedDuration(type, questions.length);
  const timeEfficiency =
    durationSeconds > 0
      ? Math.min(100, Math.round((expectedSeconds / durationSeconds) * 100))
      : 0;

  const rankPercentile = estimateRankPercentile(percentage, type);

  return {
    score,
    maxScore,
    correct,
    wrong,
    unanswered,
    accuracy,
    percentage,
    subjectBreakdown,
    weakTopics,
    subjectScores,
    timeEfficiency,
    rankPercentile,
  };
}

function buildSubjectBreakdown(
  questions: Question[],
  answerMap: Map<string, AnswerRecord>
): SubjectBreakdown[] {
  const subjects: Subject[] = ["Physics", "Chemistry", "Biology"];

  return subjects
    .map((subject) => {
      const subjectQuestions = questions.filter((q) => q.subject === subject);
      let correct = 0;
      let wrong = 0;
      let unanswered = 0;

      for (const q of subjectQuestions) {
        const answer = answerMap.get(q.id);
        if (!answer || answer.selectedOption === null) unanswered++;
        else if (answer.selectedOption === q.correctAnswer) correct++;
        else wrong++;
      }

      const total = subjectQuestions.length;
      const attempted = correct + wrong;
      const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
      return { subject, correct, wrong, unanswered, total, accuracy };
    })
    .filter((b) => b.total > 0);
}

function buildSubjectScores(breakdown: SubjectBreakdown[]): Record<Subject, number> {
  const scores: Record<Subject, number> = { Physics: 0, Chemistry: 0, Biology: 0 };
  breakdown.forEach((b) => {
    scores[b.subject] = b.correct * MARKS_CORRECT - b.wrong;
  });
  return scores;
}

function buildWeakTopics(
  questions: Question[],
  answerMap: Map<string, AnswerRecord>
): string[] {
  const topicMap = new Map<string, { correct: number; total: number }>();

  for (const q of questions) {
    const topic = q.topic || q.subject;
    const answer = answerMap.get(q.id);
    const entry = topicMap.get(topic) || { correct: 0, total: 0 };
    entry.total++;
    if (answer?.selectedOption === q.correctAnswer) entry.correct++;
    topicMap.set(topic, entry);
  }

  return Array.from(topicMap.entries())
    .filter(([, v]) => v.total >= 1 && v.correct / v.total < 0.6)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)
    .map(([topic]) => topic)
    .slice(0, 8);
}

function getExpectedDuration(type: TestType, questionCount: number): number {
  const perQuestion =
    type === "full" ? 240 : type === "omr" ? 120 : type === "subject" ? 240 : 180;
  return questionCount * perQuestion;
}

function estimateRankPercentile(percentage: number, type: TestType): number {
  const base = type === "full" ? percentage : percentage * 0.95;
  return Math.min(99, Math.max(1, Math.round(base * 0.9)));
}

export function validateSubmissionPayload(
  questions: Question[],
  answers: AnswerRecord[]
): string | null {
  if (!Array.isArray(questions) || questions.length === 0) {
    return "Invalid questions";
  }
  if (!Array.isArray(answers)) {
    return "Invalid answers";
  }
  const qIds = new Set(questions.map((q) => q.id));
  for (const a of answers) {
    if (!qIds.has(a.questionId)) {
      return "Answer references unknown question";
    }
    if (
      a.selectedOption !== null &&
      (a.selectedOption < 0 || a.selectedOption > 3)
    ) {
      return "Invalid option index";
    }
  }
  return null;
}
