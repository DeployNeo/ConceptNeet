export type Subject = "Physics" | "Chemistry" | "Biology";

export type Difficulty = "easy" | "medium" | "hard";

export type TestType = "full" | "subject" | "revision" | "omr";

export type ExamMode = "cbt" | "omr";

export type DocumentFileType = "pdf" | "docx";

export type QuestionStatus =
  | "not-visited"
  | "not-answered"
  | "answered"
  | "marked"
  | "answered-marked";

export interface Question {
  id: string;
  subject: Subject;
  topic?: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: Difficulty;
  createdAt?: Date;
  source?: "ai" | "seed" | "pdf" | "docx";
  questionNumber?: number;
}

export interface ParsedOMRQuestion {
  id: string;
  number: number;
  text: string;
  options: string[];
  correctAnswer?: number;
}

export interface UploadedTest {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  fileType: DocumentFileType;
  fileUrl?: string;
  storagePath?: string;
  questions: ParsedOMRQuestion[];
  answerKey?: number[];
  durationMinutes: number;
  questionCount: number;
  status: "draft" | "ready" | "in-progress" | "completed";
  progress?: {
    answers: AnswerRecord[];
    currentIndex: number;
    timeRemainingSeconds: number;
  };
  createdAt: Date;
  updatedAt?: Date;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: Date;
  streak: number;
  lastActiveDate?: string;
  totalTests: number;
  accuracy: number;
}

export interface TestSession {
  id: string;
  userId: string;
  type: TestType;
  subject?: Subject;
  questionIds: string[];
  questions?: Question[];
  durationMinutes: number;
  startedAt: Date;
  status: "in-progress" | "completed" | "abandoned";
}

export interface AnswerRecord {
  questionId: string;
  selectedOption: number | null;
  isMarked: boolean;
  timeSpentSeconds?: number;
}

export interface TestResult {
  id: string;
  userId: string;
  testId: string;
  type: TestType;
  subject?: Subject;
  score: number;
  maxScore: number;
  accuracy: number;
  percentage: number;
  correct: number;
  wrong: number;
  unanswered: number;
  subjectBreakdown: SubjectBreakdown[];
  subjectScores?: Record<Subject, number>;
  weakTopics: string[];
  answers: AnswerRecord[];
  completedAt: Date;
  durationSeconds: number;
  timeEfficiency?: number;
  rankPercentile?: number;
}

export interface SubjectBreakdown {
  subject: Subject;
  correct: number;
  wrong: number;
  unanswered: number;
  total: number;
  accuracy: number;
}

export interface DailyQuestionActivity {
  date: string;
  questionsSolved: number;
  questionsAttempted: number;
  correct: number;
  wrong: number;
  testsCompleted: number;
  lastUpdatedAt?: string;
  lastUpdatedTime?: string;
}

export interface Analytics {
  userId: string;
  dailyScores: { date: string; score: number; accuracy: number; percentage?: number }[];
  dailyQuestionLog?: DailyQuestionActivity[];
  questionsSolvedToday?: number;
  lastActivityTime?: string;
  subjectAccuracy: Record<Subject, number>;
  weakSubjects: Subject[];
  weakTopics?: string[];
  recentResults: string[];
  totalStudyMinutes?: number;
  updatedAt: Date;
}

export interface DashboardStats {
  totalTests: number;
  accuracy: number;
  percentage: number;
  weakSubjects: Subject[];
  weakTopics: string[];
  recentScores: { date: string; score: number; type: TestType; percentage?: number }[];
  streak: number;
  subjectAccuracy: Record<Subject, number>;
  studyTimeMinutes: number;
  rankPercentile: number;
  questionsSolvedToday: number;
  questionsAttemptedToday: number;
  correctToday: number;
  lastActivityTime: string;
  dailyQuestionLog: DailyQuestionActivity[];
}
