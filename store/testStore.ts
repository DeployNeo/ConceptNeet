import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TestVariant } from "@/lib/question-picker";
import type {
  AnswerRecord,
  Question,
  QuestionStatus,
  TestType,
  Subject,
} from "@/types";

interface TestState {
  testId: string | null;
  type: TestType | null;
  subject: Subject | undefined;
  questions: Question[];
  answers: AnswerRecord[];
  currentIndex: number;
  visitedIndices: number[];
  timeRemainingSeconds: number;
  durationMinutes: number;
  startedAt: number | null;
  isSubmitted: boolean;
  examMode: "cbt" | "omr";
  pdfUrl: string | null;
  pdfFileName: string | null;
  scoringEnabled: boolean;
  testVariant: TestVariant;

  initTest: (params: {
    testId: string;
    type: TestType;
    subject?: Subject;
    questions: Question[];
    durationMinutes: number;
    examMode?: "cbt" | "omr";
    pdfUrl?: string | null;
    pdfFileName?: string | null;
    scoringEnabled?: boolean;
    testVariant?: TestVariant;
    resume?: {
      answers: AnswerRecord[];
      currentIndex: number;
      timeRemainingSeconds: number;
    };
  }) => void;
  setAnswer: (questionId: string, option: number | null) => void;
  toggleMark: (questionId: string) => void;
  setCurrentIndex: (index: number) => void;
  tickTimer: () => void;
  getQuestionStatus: (index: number) => QuestionStatus;
  submitTest: () => void;
  resetTest: () => void;
}

const initialAnswers = (questions: Question[]): AnswerRecord[] =>
  questions.map((q) => ({
    questionId: q.id,
    selectedOption: null,
    isMarked: false,
  }));

export const useTestStore = create<TestState>()(
  persist(
    (set, get) => ({
      testId: null,
      type: null,
      subject: undefined,
      questions: [],
      answers: [],
      currentIndex: 0,
      visitedIndices: [],
      timeRemainingSeconds: 0,
      durationMinutes: 0,
      startedAt: null,
      isSubmitted: false,
      examMode: "cbt",
      pdfUrl: null,
      pdfFileName: null,
      scoringEnabled: false,
      testVariant: "standard" as TestVariant,

      initTest: ({
        testId,
        type,
        subject,
        questions,
        durationMinutes,
        examMode = "cbt",
        pdfUrl = null,
        pdfFileName = null,
        scoringEnabled = false,
        testVariant = "standard",
        resume,
      }) => {
        set({
          testId,
          type,
          subject,
          questions,
          answers: resume?.answers ?? initialAnswers(questions),
          currentIndex: resume?.currentIndex ?? 0,
          visitedIndices: resume ? [resume.currentIndex] : [0],
          timeRemainingSeconds:
            resume?.timeRemainingSeconds ?? durationMinutes * 60,
          durationMinutes,
          startedAt: Date.now(),
          isSubmitted: false,
          examMode,
          pdfUrl,
          pdfFileName,
          scoringEnabled,
          testVariant,
        });
      },

      setAnswer: (questionId, option) => {
        set((state) => ({
          answers: state.answers.map((a) =>
            a.questionId === questionId ? { ...a, selectedOption: option } : a
          ),
        }));
      },

      toggleMark: (questionId) => {
        set((state) => ({
          answers: state.answers.map((a) =>
            a.questionId === questionId ? { ...a, isMarked: !a.isMarked } : a
          ),
        }));
      },

      setCurrentIndex: (index) =>
        set((state) => ({
          currentIndex: index,
          visitedIndices: state.visitedIndices.includes(index)
            ? state.visitedIndices
            : [...state.visitedIndices, index],
        })),

      tickTimer: () => {
        const { timeRemainingSeconds, isSubmitted } = get();
        if (!isSubmitted && timeRemainingSeconds > 0) {
          set({ timeRemainingSeconds: timeRemainingSeconds - 1 });
        }
      },

      getQuestionStatus: (index) => {
        const { answers, visitedIndices } = get();
        const answer = answers[index];
        if (!answer) return "not-visited";
        const visited =
          visitedIndices.includes(index) ||
          answer.selectedOption !== null ||
          answer.isMarked;
        if (!visited) return "not-visited";
        if (answer.isMarked && answer.selectedOption !== null) return "answered-marked";
        if (answer.isMarked) return "marked";
        if (answer.selectedOption !== null) return "answered";
        return "not-answered";
      },

      submitTest: () => set({ isSubmitted: true }),

      resetTest: () =>
        set({
          testId: null,
          type: null,
          subject: undefined,
          questions: [],
          answers: [],
          currentIndex: 0,
          visitedIndices: [],
          timeRemainingSeconds: 0,
          durationMinutes: 0,
          startedAt: null,
          isSubmitted: false,
          examMode: "cbt",
          pdfUrl: null,
          pdfFileName: null,
          scoringEnabled: false,
          testVariant: "standard" as TestVariant,
        }),
    }),
    {
      name: "examflow-test-session",
      partialize: (state) => ({
        testId: state.testId,
        type: state.type,
        subject: state.subject,
        questions: state.questions,
        answers: state.answers,
        currentIndex: state.currentIndex,
        visitedIndices: state.visitedIndices,
        timeRemainingSeconds: state.timeRemainingSeconds,
        durationMinutes: state.durationMinutes,
        startedAt: state.startedAt,
        isSubmitted: state.isSubmitted,
        examMode: state.examMode,
        pdfUrl: state.pdfUrl,
        pdfFileName: state.pdfFileName,
        scoringEnabled: state.scoringEnabled,
        testVariant: state.testVariant,
      }),
    }
  )
);
