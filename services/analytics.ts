import { getAnalytics, getUserResults } from "@/services/firestore";
import { getUserProfile } from "@/services/auth";
import { buildActivitySnapshot } from "@/lib/daily-activity";
import type { DashboardStats, Subject, TestResult, TestType } from "@/types";

const LOCAL_RESULTS_KEY = "neetace_local_results";

export interface LocalResult {
  id: string;
  score: number;
  accuracy: number;
  type: TestType;
  completedAt: string;
}

export type LocalFullResult = Omit<TestResult, "completedAt"> & {
  completedAt: string;
};

const LOCAL_FULL_KEY = "neetace_local_full_results";

const DEFAULT_SUBJECT_ACCURACY: Record<Subject, number> = {
  Physics: 0,
  Chemistry: 0,
  Biology: 0,
};

export function getLocalResults(): LocalResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_RESULTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalResult(result: LocalResult): void {
  const existing = getLocalResults();
  existing.unshift(result);
  localStorage.setItem(LOCAL_RESULTS_KEY, JSON.stringify(existing.slice(0, 20)));
}

export function saveLocalFullResult(result: LocalFullResult): void {
  const existing = getLocalFullResults();
  existing.unshift(result);
  localStorage.setItem(LOCAL_FULL_KEY, JSON.stringify(existing.slice(0, 20)));
  saveLocalResult({
    id: result.id,
    score: result.score,
    accuracy: result.accuracy,
    type: result.type,
    completedAt: result.completedAt,
  });
}

export function getLocalFullResults(): LocalFullResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_FULL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getLocalFullResultById(id: string): TestResult | null {
  const found = getLocalFullResults().find((r) => r.id === id);
  if (!found) return null;
  return { ...found, completedAt: new Date(found.completedAt) };
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const [profile, analytics, results] = await Promise.all([
    getUserProfile(userId),
    getAnalytics(userId),
    getUserResults(userId, 5),
  ]);

  const localResults = getLocalResults();

  const recentScores =
    results.length > 0
      ? results.map((r) => ({
          date: r.completedAt.toISOString().split("T")[0],
          score: r.score,
          type: r.type,
          percentage: r.percentage ?? r.accuracy,
        }))
      : localResults.map((r) => ({
          date: r.completedAt.split("T")[0],
          score: r.score,
          type: r.type,
          percentage: r.accuracy,
        }));

  const subjectAccuracy: Record<Subject, number> = {
    ...DEFAULT_SUBJECT_ACCURACY,
    ...(analytics?.subjectAccuracy || {}),
  };

  const lastPct = recentScores[0]?.percentage ?? profile?.accuracy ?? 0;

  const cloudDays = (analytics?.dailyQuestionLog ?? []).map((d) => ({
    date: d.date,
    questionsSolved: d.questionsSolved,
    questionsAttempted: d.questionsAttempted,
    correct: d.correct,
    wrong: d.wrong,
    testsCompleted: d.testsCompleted,
    lastUpdatedAt: d.lastUpdatedAt ?? "",
    lastUpdatedTime: d.lastUpdatedTime ?? "—",
  }));
  const activity = buildActivitySnapshot(cloudDays);

  return {
    totalTests: profile?.totalTests ?? localResults.length,
    accuracy: profile?.accuracy ?? averageAccuracy(localResults),
    percentage: lastPct,
    weakSubjects:
      analytics?.weakSubjects?.length
        ? analytics.weakSubjects
        : inferWeakSubjects(subjectAccuracy),
    weakTopics: analytics?.weakTopics ?? [],
    recentScores: recentScores.slice(0, 5),
    streak: profile?.streak ?? 1,
    subjectAccuracy,
    studyTimeMinutes: analytics?.totalStudyMinutes ?? 0,
    rankPercentile: Math.min(99, Math.max(1, Math.round(lastPct * 0.85))),
    questionsSolvedToday: activity.totalSolvedToday,
    questionsAttemptedToday: activity.today.questionsAttempted,
    correctToday: activity.today.correct,
    lastActivityTime: activity.lastActivityTime,
    dailyQuestionLog: activity.last7Days,
  };
}

function inferWeakSubjects(subjectAccuracy: Record<string, number>): Subject[] {
  const entries = Object.entries(subjectAccuracy) as [Subject, number][];
  const weak = entries
    .filter(([, acc]) => acc > 0 && acc < 70)
    .sort((a, b) => a[1] - b[1])
    .map(([s]) => s);
  return weak.length > 0 ? weak.slice(0, 2) : ["Chemistry"];
}

function averageAccuracy(results: LocalResult[]): number {
  if (results.length === 0) return 0;
  return Math.round(
    results.reduce((sum, r) => sum + r.accuracy, 0) / results.length
  );
}
