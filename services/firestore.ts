import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getFirebaseDb, isFirebaseConfigured } from "@/firebase/config";
import { stripUndefined } from "@/lib/firestore-utils";
import { isCloudDocumentId } from "@/lib/firestore-id";
import { ensureUserProfile } from "@/services/auth";
import { waitForAuthReady } from "@/lib/firebase-auth-ready";
import { tryServerGet, tryServerPost } from "@/lib/server-api";
import type {
  Question,
  TestSession,
  TestResult,
  Subject,
  AnswerRecord,
  Analytics,
} from "@/types";
import { getTodayDateString, toDate } from "@/lib/utils";

export async function saveQuestion(
  question: Question,
  userId: string
): Promise<string> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, "questions"));
  await setDoc(
    ref,
    stripUndefined({
      subject: question.subject,
      topic: question.topic,
      text: question.text,
      options: question.options,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      difficulty: question.difficulty,
      source: question.source ?? "ai",
      createdBy: userId,
      createdAt: serverTimestamp(),
    })
  );
  return ref.id;
}

export async function saveQuestions(
  questions: Question[],
  userId: string
): Promise<Question[]> {
  const { questions: saved } = await tryServerPost<{ questions: Question[] }>(
    "/api/questions/save",
    { questions },
    async () => {
      const out: Question[] = [];
      for (const q of questions) {
        const id = await saveQuestion(q, userId);
        out.push({ ...q, id });
      }
      return { questions: out };
    }
  );
  return saved;
}

export async function createTestSession(
  session: Omit<TestSession, "id" | "startedAt" | "questions"> & {
    startedAt?: Date;
  }
): Promise<string> {
  const auth = getAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("You must be signed in to start a test");
  if (session.userId !== currentUser.uid) throw new Error("User ID mismatch");

  await waitForAuthReady();
  await ensureUserProfile(currentUser);

  const { testId } = await tryServerPost<{ testId: string }>(
    "/api/tests/create",
    {
      userId: session.userId,
      type: session.type,
      subject: session.subject,
      questionIds: session.questionIds,
      durationMinutes: session.durationMinutes,
      status: "in-progress",
    },
    async () => {
      const db = getFirebaseDb();
      const ref = doc(collection(db, "tests"));
      await setDoc(
        ref,
        stripUndefined({
          userId: session.userId,
          type: session.type,
          subject: session.subject ?? null,
          questionIds: session.questionIds,
          durationMinutes: session.durationMinutes,
          status: "in-progress",
          answers: [],
          currentIndex: 0,
          startedAt: serverTimestamp(),
        })
      );
      return { testId: ref.id };
    }
  );
  return testId;
}

export async function updateTestSession(
  testId: string,
  data: Partial<TestSession>
): Promise<void> {
  if (!isCloudDocumentId(testId) || !isFirebaseConfigured()) return;
  await waitForAuthReady();
  const db = getFirebaseDb();
  const { questions: _q, id: _id, startedAt: _s, ...rest } = data;
  await updateDoc(doc(db, "tests", testId), stripUndefined(rest as Record<string, unknown>));
}

const submittedTests = new Set<string>();

export async function saveTestResult(result: Omit<TestResult, "id">): Promise<string> {
  const auth = getAuth();
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== result.userId) {
    throw new Error("Not authorized to save this result");
  }

  const dedupeKey = `${result.userId}-${result.testId}`;
  if (submittedTests.has(dedupeKey)) {
    throw new Error("Result already submitted for this test");
  }

  await waitForAuthReady();
  await ensureUserProfile(currentUser);

  const { resultId } = await tryServerPost<{ resultId: string }>(
    "/api/results/save",
    result,
    async () => {
      const db = getFirebaseDb();
      const ref = doc(collection(db, "results"));
      const { completedAt: _c, ...payload } = result;

      await setDoc(
        ref,
        stripUndefined({
          ...payload,
          percentage: payload.percentage ?? payload.accuracy,
          completedAt: serverTimestamp(),
        })
      );

      await updateUserStats(result.userId, result);
      await updateAnalytics(result.userId, ref.id, result);

      if (isCloudDocumentId(result.testId)) {
        await updateDoc(doc(db, "tests", result.testId), {
          status: "completed",
          completedAt: serverTimestamp(),
        }).catch(() => undefined);
      }

      return { resultId: ref.id };
    }
  );

  submittedTests.add(dedupeKey);
  return resultId;
}

async function updateUserStats(
  userId: string,
  result: Omit<TestResult, "id">
): Promise<void> {
  const db = getFirebaseDb();
  const userRef = doc(db, "users", userId);
  const snap = await getDoc(userRef);
  const data = snap.exists() ? snap.data() : {};

  const today = getTodayDateString();
  const lastActive = data.lastActiveDate as string | undefined;
  let streak = (data.streak as number) ?? 0;

  if (lastActive !== today) {
    if (lastActive) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];
      streak = lastActive === yesterdayStr ? streak + 1 : 1;
    } else {
      streak = 1;
    }
  }

  const totalTests = ((data.totalTests as number) ?? 0) + 1;
  const prevAccuracy = (data.accuracy as number) ?? 0;
  const accuracy = Math.round(
    (prevAccuracy * (totalTests - 1) + result.accuracy) / totalTests
  );

  await setDoc(
    userRef,
    stripUndefined({
      uid: userId,
      streak,
      lastActiveDate: today,
      totalTests,
      accuracy,
    }),
    { merge: true }
  );
}

async function updateAnalytics(
  userId: string,
  resultId: string,
  result: Omit<TestResult, "id">
): Promise<void> {
  const db = getFirebaseDb();
  const analyticsRef = doc(db, "analytics", userId);
  const snap = await getDoc(analyticsRef);
  const today = getTodayDateString();
  const studyMinutes = Math.round(result.durationSeconds / 60);

  const dailyEntry = {
    date: today,
    score: result.score,
    accuracy: result.accuracy,
    percentage: result.percentage ?? result.accuracy,
  };

  if (!snap.exists()) {
    const subjectAccuracy: Record<string, number> = {
      Physics: 0,
      Chemistry: 0,
      Biology: 0,
    };
    result.subjectBreakdown.forEach((b) => {
      subjectAccuracy[b.subject] = b.accuracy;
    });

    await setDoc(
      analyticsRef,
      stripUndefined({
        userId,
        dailyScores: [dailyEntry],
        subjectAccuracy,
        weakSubjects: getWeakSubjectsFromBreakdown(result.subjectBreakdown),
        weakTopics: result.weakTopics,
        recentResults: [resultId],
        totalStudyMinutes: studyMinutes,
        updatedAt: serverTimestamp(),
      })
    );
    return;
  }

  const data = snap.data();
  const prevDaily: { date: string; score: number; accuracy: number }[] =
    data.dailyScores || [];

  const dailyScores = prevDaily.some((d) => d.date === today)
    ? prevDaily.map((d) => (d.date === today ? dailyEntry : d))
    : [...prevDaily, dailyEntry].slice(-30);

  const subjectAccuracy = { ...(data.subjectAccuracy || {}) };
  result.subjectBreakdown.forEach((b) => {
    const prev = subjectAccuracy[b.subject] ?? b.accuracy;
    subjectAccuracy[b.subject] = Math.round((prev + b.accuracy) / 2);
  });

  const recentResults = [...(data.recentResults || []), resultId].slice(-10);
  const weakTopics = Array.from(
    new Set([...(data.weakTopics || []), ...result.weakTopics])
  ).slice(-15);

  await setDoc(
    analyticsRef,
    stripUndefined({
      userId,
      dailyScores,
      subjectAccuracy,
      weakSubjects: getWeakSubjectsFromBreakdown(result.subjectBreakdown),
      weakTopics,
      recentResults,
      totalStudyMinutes: ((data.totalStudyMinutes as number) ?? 0) + studyMinutes,
      updatedAt: serverTimestamp(),
    }),
    { merge: true }
  );
}

function getWeakSubjectsFromBreakdown(
  breakdown: TestResult["subjectBreakdown"]
): Subject[] {
  return breakdown
    .filter((b) => b.accuracy < 60 && b.total > 0)
    .map((b) => b.subject)
    .slice(0, 2);
}

function normalizeTestResult(result: TestResult): TestResult {
  return { ...result, completedAt: toDate(result.completedAt) };
}

function mapResultDoc(id: string, data: Record<string, unknown>): TestResult {
  return {
    id,
    userId: String(data.userId ?? ""),
    testId: String(data.testId ?? ""),
    type: data.type as TestResult["type"],
    subject: data.subject as TestResult["subject"],
    score: Number(data.score ?? 0),
    maxScore: Number(data.maxScore ?? 0),
    accuracy: Number(data.accuracy ?? 0),
    percentage: Number(data.percentage ?? data.accuracy ?? 0),
    correct: Number(data.correct ?? 0),
    wrong: Number(data.wrong ?? 0),
    unanswered: Number(data.unanswered ?? 0),
    subjectBreakdown: (data.subjectBreakdown as TestResult["subjectBreakdown"]) ?? [],
    subjectScores: data.subjectScores as TestResult["subjectScores"],
    weakTopics: (data.weakTopics as string[]) ?? [],
    answers: (data.answers as TestResult["answers"]) ?? [],
    completedAt: toDate(data.completedAt),
    durationSeconds: Number(data.durationSeconds ?? 0),
    timeEfficiency: Number(data.timeEfficiency ?? 0),
    rankPercentile: Number(data.rankPercentile ?? 0),
  };
}

export async function getUserResults(
  userId: string,
  max = 10
): Promise<TestResult[]> {
  if (!isFirebaseConfigured()) return [];

  const { results } = await tryServerGet<{ results: TestResult[] }>(
    `/api/results/list?max=${max}`,
    async () => {
      const db = getFirebaseDb();
      try {
        const q = query(
          collection(db, "results"),
          where("userId", "==", userId),
          orderBy("completedAt", "desc"),
          limit(max)
        );
        const snap = await getDocs(q);
        return { results: snap.docs.map((d) => mapResultDoc(d.id, d.data())) };
      } catch {
        const fallback = query(
          collection(db, "results"),
          where("userId", "==", userId),
          limit(50)
        );
        const snap = await getDocs(fallback);
        return {
          results: snap.docs
            .map((d) => mapResultDoc(d.id, d.data()))
            .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
            .slice(0, max),
        };
      }
    }
  );
  return results.map(normalizeTestResult);
}

export async function getResultById(resultId: string): Promise<TestResult | null> {
  if (!isFirebaseConfigured()) return null;
  if (resultId.startsWith("local-")) return null;

  const { result } = await tryServerGet<{ result: TestResult | null }>(
    `/api/results/${resultId}`,
    async () => {
      const db = getFirebaseDb();
      const snap = await getDoc(doc(db, "results", resultId));
      if (!snap.exists()) return { result: null };
      return { result: mapResultDoc(snap.id, snap.data()) };
    }
  );
  return result ? normalizeTestResult(result) : null;
}

export async function getAnalytics(userId: string): Promise<Analytics | null> {
  if (!isFirebaseConfigured()) return null;
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, "analytics", userId));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    userId: data.userId,
    dailyScores: data.dailyScores || [],
    subjectAccuracy: data.subjectAccuracy || {
      Physics: 0,
      Chemistry: 0,
      Biology: 0,
    },
    weakSubjects: data.weakSubjects || [],
    weakTopics: data.weakTopics || [],
    recentResults: data.recentResults || [],
    totalStudyMinutes: data.totalStudyMinutes ?? 0,
    updatedAt: (data.updatedAt as Timestamp)?.toDate?.() || new Date(),
  };
}

export async function saveTestProgress(
  testId: string,
  answers: AnswerRecord[],
  currentIndex: number,
  timeRemainingSeconds?: number
): Promise<void> {
  if (!isCloudDocumentId(testId) || !isFirebaseConfigured()) return;
  await waitForAuthReady();

  await tryServerPost(
    "/api/tests/progress",
    { testId, answers, currentIndex, timeRemainingSeconds },
    async () => {
      const db = getFirebaseDb();
      await updateDoc(
        doc(db, "tests", testId),
        stripUndefined({
          answers,
          currentIndex,
          timeRemainingSeconds,
          lastSavedAt: serverTimestamp(),
          status: "in-progress",
        })
      );
      return { ok: true };
    }
  );
}
