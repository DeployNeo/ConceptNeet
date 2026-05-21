import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase-admin";
import { getTodayDateString, toDate } from "@/lib/utils-core";
import type {
  AnswerRecord,
  DashboardStats,
  ParsedOMRQuestion,
  Question,
  Subject,
  TestResult,
  TestSession,
  TestType,
  UploadedTest,
  UserProfile,
} from "@/types";

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined) continue;
    if (val !== null && typeof val === "object" && !Array.isArray(val)) {
      out[key] = stripUndefined(val as Record<string, unknown>);
    } else {
      out[key] = val;
    }
  }
  return out;
}

function getWeakSubjectsFromBreakdown(
  breakdown: TestResult["subjectBreakdown"]
): Subject[] {
  return breakdown
    .filter((b) => b.accuracy < 60 && b.total > 0)
    .map((b) => b.subject)
    .slice(0, 2);
}

export async function adminSaveQuestions(
  uid: string,
  questions: Question[]
): Promise<Question[]> {
  const db = getAdminDb();
  const saved: Question[] = [];
  for (const q of questions) {
    const ref = db.collection("questions").doc();
    await ref.set(
      stripUndefined({
        subject: q.subject,
        topic: q.topic ?? null,
        text: q.text,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty,
        source: q.source ?? "ai",
        createdBy: uid,
        createdAt: FieldValue.serverTimestamp(),
      })
    );
    saved.push({ ...q, id: ref.id });
  }
  return saved;
}

export async function adminEnsureUserProfile(
  uid: string,
  email?: string,
  displayName?: string
): Promise<void> {
  const db = getAdminDb();
  const ref = db.collection("users").doc(uid);
  const snap = await ref.get();
  if (snap.exists) return;

  await ref.set(
    stripUndefined({
      uid,
      email: email || "",
      displayName: displayName || "NEET Student",
      createdAt: FieldValue.serverTimestamp(),
      streak: 1,
      lastActiveDate: getTodayDateString(),
      totalTests: 0,
      accuracy: 0,
    })
  );
}

export async function adminCreateTestSession(
  uid: string,
  session: Omit<TestSession, "id" | "startedAt" | "questions">
): Promise<string> {
  if (session.userId !== uid) throw new Error("User ID mismatch");
  await adminEnsureUserProfile(uid);
  const db = getAdminDb();
  const ref = db.collection("tests").doc();
  await ref.set(
    stripUndefined({
      userId: session.userId,
      type: session.type,
      subject: session.subject ?? null,
      questionIds: session.questionIds,
      durationMinutes: session.durationMinutes,
      status: "in-progress",
      answers: [],
      currentIndex: 0,
      startedAt: FieldValue.serverTimestamp(),
    })
  );
  return ref.id;
}

export async function adminSaveTestProgress(
  uid: string,
  testId: string,
  answers: AnswerRecord[],
  currentIndex: number,
  timeRemainingSeconds?: number
): Promise<void> {
  const db = getAdminDb();
  const ref = db.collection("tests").doc(testId);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.userId !== uid) {
    throw new Error("Test not found or access denied");
  }
  await ref.update(
    stripUndefined({
      answers,
      currentIndex,
      timeRemainingSeconds,
      lastSavedAt: FieldValue.serverTimestamp(),
      status: "in-progress",
    })
  );
}

const submittedTests = new Set<string>();

export async function adminSaveTestResult(
  uid: string,
  result: Omit<TestResult, "id">
): Promise<string> {
  if (result.userId !== uid) throw new Error("Not authorized");

  const dedupeKey = `${result.userId}-${result.testId}`;
  if (submittedTests.has(dedupeKey)) {
    throw new Error("Result already submitted for this test");
  }

  await adminEnsureUserProfile(uid);
  const db = getAdminDb();
  const ref = db.collection("results").doc();
  const { completedAt: _completedAt, ...payload } = result;
  void _completedAt;

  await ref.set(
    stripUndefined({
      ...payload,
      percentage: payload.percentage ?? payload.accuracy,
      completedAt: FieldValue.serverTimestamp(),
    })
  );

  submittedTests.add(dedupeKey);
  await adminUpdateUserStats(uid, result);
  await adminUpdateAnalytics(uid, ref.id, result);
  await adminRecordQuestionActivity(uid, {
    total: result.correct + result.wrong + result.unanswered,
    attempted: result.correct + result.wrong,
    correct: result.correct,
    wrong: result.wrong,
  });

  if (result.testId && !result.testId.startsWith("local-") && !result.testId.startsWith("test-")) {
    await db
      .collection("tests")
      .doc(result.testId)
      .update({
        status: "completed",
        completedAt: FieldValue.serverTimestamp(),
      })
      .catch(() => undefined);
  }

  return ref.id;
}

async function adminUpdateUserStats(
  userId: string,
  result: Omit<TestResult, "id">
): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection("users").doc(userId);
  const snap = await userRef.get();
  const data = snap.exists ? snap.data()! : {};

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

  await userRef.set(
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

function formatActivityTime(date = new Date()): string {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export async function adminRecordQuestionActivity(
  uid: string,
  stats: { total: number; attempted: number; correct: number; wrong: number }
): Promise<void> {
  const db = getAdminDb();
  const ref = db.collection("analytics").doc(uid);
  const snap = await ref.get();
  const today = getTodayDateString();
  const now = new Date();

  const entry = {
    date: today,
    questionsSolved: stats.total,
    questionsAttempted: stats.attempted,
    correct: stats.correct,
    wrong: stats.wrong,
    testsCompleted: 1,
    lastUpdatedAt: now.toISOString(),
    lastUpdatedTime: formatActivityTime(now),
  };

  if (!snap.exists) {
    await ref.set(
      stripUndefined({
        userId: uid,
        dailyQuestionLog: [entry],
        questionsSolvedToday: stats.total,
        lastActivityTime: entry.lastUpdatedTime,
        updatedAt: FieldValue.serverTimestamp(),
      }),
      { merge: true }
    );
    return;
  }

  const data = snap.data()!;
  const prev: Array<Record<string, unknown>> = data.dailyQuestionLog || [];
  const idx = prev.findIndex((d) => d.date === today);

  let todayRow: Record<string, unknown>;
  if (idx >= 0) {
    const old = prev[idx];
    todayRow = {
      date: today,
      questionsSolved: Number(old.questionsSolved ?? 0) + stats.total,
      questionsAttempted: Number(old.questionsAttempted ?? 0) + stats.attempted,
      correct: Number(old.correct ?? 0) + stats.correct,
      wrong: Number(old.wrong ?? 0) + stats.wrong,
      testsCompleted: Number(old.testsCompleted ?? 0) + 1,
      lastUpdatedAt: entry.lastUpdatedAt,
      lastUpdatedTime: entry.lastUpdatedTime,
    };
    prev[idx] = todayRow;
  } else {
    todayRow = entry;
    prev.push(todayRow);
  }

  await ref.set(
    stripUndefined({
      dailyQuestionLog: prev.slice(-60),
      questionsSolvedToday: todayRow.questionsSolved,
      lastActivityTime: todayRow.lastUpdatedTime,
      updatedAt: FieldValue.serverTimestamp(),
    }),
    { merge: true }
  );
}

async function adminUpdateAnalytics(
  userId: string,
  resultId: string,
  result: Omit<TestResult, "id">
): Promise<void> {
  const db = getAdminDb();
  const analyticsRef = db.collection("analytics").doc(userId);
  const snap = await analyticsRef.get();
  const today = getTodayDateString();
  const studyMinutes = Math.round(result.durationSeconds / 60);

  const dailyEntry = {
    date: today,
    score: result.score,
    accuracy: result.accuracy,
    percentage: result.percentage ?? result.accuracy,
  };

  if (!snap.exists) {
    const subjectAccuracy: Record<string, number> = {
      Physics: 0,
      Chemistry: 0,
      Biology: 0,
    };
    result.subjectBreakdown.forEach((b) => {
      subjectAccuracy[b.subject] = b.accuracy;
    });

    await analyticsRef.set(
      stripUndefined({
        userId,
        dailyScores: [dailyEntry],
        subjectAccuracy,
        weakSubjects: getWeakSubjectsFromBreakdown(result.subjectBreakdown),
        weakTopics: result.weakTopics,
        recentResults: [resultId],
        totalStudyMinutes: studyMinutes,
        updatedAt: FieldValue.serverTimestamp(),
      })
    );
    return;
  }

  const data = snap.data()!;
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

  await analyticsRef.set(
    stripUndefined({
      userId,
      dailyScores,
      subjectAccuracy,
      weakSubjects: getWeakSubjectsFromBreakdown(result.subjectBreakdown),
      weakTopics,
      recentResults,
      totalStudyMinutes: ((data.totalStudyMinutes as number) ?? 0) + studyMinutes,
      updatedAt: FieldValue.serverTimestamp(),
    }),
    { merge: true }
  );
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

export async function adminGetUserResults(
  uid: string,
  max = 10
): Promise<TestResult[]> {
  const db = getAdminDb();
  try {
    const snap = await db
      .collection("results")
      .where("userId", "==", uid)
      .orderBy("completedAt", "desc")
      .limit(max)
      .get();
    return snap.docs.map((d) => mapResultDoc(d.id, d.data()));
  } catch {
    const snap = await db.collection("results").where("userId", "==", uid).limit(50).get();
    return snap.docs
      .map((d) => mapResultDoc(d.id, d.data()))
      .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
      .slice(0, max);
  }
}

export async function adminGetResultById(
  uid: string,
  resultId: string
): Promise<TestResult | null> {
  const db = getAdminDb();
  const snap = await db.collection("results").doc(resultId).get();
  if (!snap.exists) return null;
  const data = snap.data()!;
  if (data.userId !== uid) return null;
  return mapResultDoc(snap.id, data);
}

export async function adminGetDashboardStats(uid: string): Promise<DashboardStats> {
  const db = getAdminDb();
  const [userSnap, analyticsSnap, resultsSnap] = await Promise.all([
    db.collection("users").doc(uid).get(),
    db.collection("analytics").doc(uid).get(),
    db
      .collection("results")
      .where("userId", "==", uid)
      .orderBy("completedAt", "desc")
      .limit(5)
      .get()
      .catch(() =>
        db.collection("results").where("userId", "==", uid).limit(20).get()
      ),
  ]);

  const userData = userSnap.exists ? userSnap.data()! : {};
  const analyticsData = analyticsSnap.exists ? analyticsSnap.data()! : {};

  const recentScores = resultsSnap.docs
    .map((d) => {
      const data = d.data();
      const completedAt = (data.completedAt as Timestamp)?.toDate?.();
      return {
        date: completedAt?.toISOString?.().split("T")[0] || new Date().toISOString().split("T")[0],
        score: data.score ?? 0,
        type: data.type as TestType,
        percentage: data.percentage ?? data.accuracy ?? 0,
        _time: completedAt?.getTime() ?? 0,
      };
    })
    .sort((a, b) => b._time - a._time)
    .slice(0, 5)
        .map((row) => {
          const { _time: _sortKey, ...rest } = row;
          void _sortKey;
          return rest;
        });

  const subjectAccuracy: Record<Subject, number> = {
    Physics: 0,
    Chemistry: 0,
    Biology: 0,
    ...((analyticsData.subjectAccuracy as Partial<Record<Subject, number>>) || {}),
  };

  const lastPercentage =
    recentScores[0]?.percentage ?? (userData.accuracy as number) ?? 0;

  const dailyQuestionLog = (
    (analyticsData.dailyQuestionLog as Array<Record<string, unknown>>) || []
  ).map((d) => ({
    date: String(d.date ?? ""),
    questionsSolved: Number(d.questionsSolved ?? 0),
    questionsAttempted: Number(d.questionsAttempted ?? 0),
    correct: Number(d.correct ?? 0),
    wrong: Number(d.wrong ?? 0),
    testsCompleted: Number(d.testsCompleted ?? 0),
    lastUpdatedAt: d.lastUpdatedAt as string | undefined,
    lastUpdatedTime: d.lastUpdatedTime as string | undefined,
  }));

  const today = getTodayDateString();
  const todayLog = dailyQuestionLog.find((d) => d.date === today);

  return {
    totalTests: (userData.totalTests as number) ?? recentScores.length,
    accuracy: (userData.accuracy as number) ?? 0,
    percentage: lastPercentage,
    weakSubjects: (analyticsData.weakSubjects as Subject[]) || ["Chemistry"],
    weakTopics: (analyticsData.weakTopics as string[]) || [],
    recentScores,
    streak: (userData.streak as number) ?? 1,
    subjectAccuracy,
    studyTimeMinutes: (analyticsData.totalStudyMinutes as number) ?? 0,
    rankPercentile: Math.min(99, Math.max(1, Math.round(lastPercentage * 0.85))),
    questionsSolvedToday:
      todayLog?.questionsSolved ??
      Number(analyticsData.questionsSolvedToday ?? 0),
    questionsAttemptedToday: todayLog?.questionsAttempted ?? 0,
    correctToday: todayLog?.correct ?? 0,
    lastActivityTime:
      todayLog?.lastUpdatedTime ??
      String(analyticsData.lastActivityTime ?? "—"),
    dailyQuestionLog,
  };
}

export async function adminGetUserProfile(uid: string): Promise<UserProfile | null> {
  const db = getAdminDb();
  const snap = await db.collection("users").doc(uid).get();
  if (!snap.exists) return null;
  const data = snap.data()!;
  return {
    uid: data.uid,
    email: data.email,
    displayName: data.displayName,
    photoURL: data.photoURL,
    createdAt: (data.createdAt as Timestamp)?.toDate?.() || new Date(),
    streak: data.streak ?? 0,
    lastActiveDate: data.lastActiveDate,
    totalTests: data.totalTests ?? 0,
    accuracy: data.accuracy ?? 0,
  };
}

function mapUploadedTestDoc(id: string, data: Record<string, unknown>): UploadedTest {
  return {
    id,
    userId: String(data.userId ?? ""),
    title: String(data.title ?? ""),
    fileName: String(data.fileName ?? ""),
    fileType: (data.fileType as UploadedTest["fileType"]) ?? "pdf",
    fileUrl: data.fileUrl as string | undefined,
    storagePath: data.storagePath as string | undefined,
    questions: (data.questions as ParsedOMRQuestion[]) ?? [],
    answerKey: data.answerKey as number[] | undefined,
    durationMinutes: Number(data.durationMinutes ?? 180),
    questionCount: Number(data.questionCount ?? 0),
    status: (data.status as UploadedTest["status"]) ?? "ready",
    progress: data.progress as UploadedTest["progress"],
    createdAt: (data.createdAt as Timestamp)?.toDate?.() ?? new Date(),
    updatedAt: (data.updatedAt as Timestamp)?.toDate?.(),
  };
}

export async function adminCreateUploadedTest(
  uid: string,
  payload: {
    title: string;
    fileName: string;
    fileType: UploadedTest["fileType"];
    fileUrl?: string;
    storagePath?: string;
    questions: ParsedOMRQuestion[];
    answerKey?: number[];
    durationMinutes: number;
    questionCount?: number;
  }
): Promise<string> {
  if (!uid) throw new Error("User ID required");
  await adminEnsureUserProfile(uid);
  const db = getAdminDb();
  const ref = db.collection("uploaded_tests").doc();
  await ref.set(
    stripUndefined({
      userId: uid,
      title: payload.title,
      fileName: payload.fileName,
      fileType: payload.fileType,
      fileUrl: payload.fileUrl ?? null,
      storagePath: payload.storagePath ?? null,
      questions: payload.questions,
      answerKey: payload.answerKey ?? null,
      durationMinutes: payload.durationMinutes,
      questionCount: payload.questionCount ?? payload.questions.length,
      status: "ready",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  );
  return ref.id;
}

export async function adminGetUploadedTest(
  uid: string,
  testId: string
): Promise<UploadedTest | null> {
  const db = getAdminDb();
  const snap = await db.collection("uploaded_tests").doc(testId).get();
  if (!snap.exists) return null;
  const data = snap.data()!;
  if (data.userId !== uid) return null;
  return mapUploadedTestDoc(snap.id, data);
}

export async function adminListUploadedTests(
  uid: string,
  max = 10
): Promise<UploadedTest[]> {
  const db = getAdminDb();
  try {
    const snap = await db
      .collection("uploaded_tests")
      .where("userId", "==", uid)
      .orderBy("createdAt", "desc")
      .limit(max)
      .get();
    return snap.docs.map((d) => mapUploadedTestDoc(d.id, d.data()));
  } catch {
    const snap = await db
      .collection("uploaded_tests")
      .where("userId", "==", uid)
      .limit(50)
      .get();
    return snap.docs
      .map((d) => mapUploadedTestDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, max);
  }
}

export async function adminSaveUploadedTestProgress(
  uid: string,
  testId: string,
  answers: AnswerRecord[],
  currentIndex: number,
  timeRemainingSeconds: number
): Promise<void> {
  const db = getAdminDb();
  const ref = db.collection("uploaded_tests").doc(testId);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.userId !== uid) {
    throw new Error("Uploaded test not found or access denied");
  }
  await ref.update(
    stripUndefined({
      status: "in-progress",
      progress: { answers, currentIndex, timeRemainingSeconds },
      updatedAt: FieldValue.serverTimestamp(),
    })
  );
}

export async function adminMarkUploadedTestCompleted(
  uid: string,
  testId: string
): Promise<void> {
  const db = getAdminDb();
  const ref = db.collection("uploaded_tests").doc(testId);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.userId !== uid) {
    throw new Error("Uploaded test not found or access denied");
  }
  await ref.update({
    status: "completed",
    updatedAt: FieldValue.serverTimestamp(),
  });
}
