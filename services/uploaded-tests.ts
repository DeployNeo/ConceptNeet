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
import { waitForAuthReady } from "@/lib/firebase-auth-ready";
import { ensureUserProfile } from "@/services/auth";
import { tryServerGet, tryServerPost } from "@/lib/server-api";
import type { AnswerRecord, ParsedOMRQuestion, UploadedTest } from "@/types";

const LOCAL_KEY = "examflow-uploaded-tests";

function saveLocal(test: UploadedTest): void {
  if (typeof window === "undefined") return;
  const all = listLocal().filter((t) => t.id !== test.id);
  all.unshift(test);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(all.slice(0, 20)));
}

function listLocal(): UploadedTest[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UploadedTest[];
  } catch {
    return [];
  }
}

function parseDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as Timestamp).toDate();
  }
  if (typeof value === "string" || typeof value === "number") {
    return new Date(value);
  }
  return new Date();
}

function mapDoc(id: string, data: Record<string, unknown>): UploadedTest {
  return {
    id,
    userId: data.userId as string,
    title: data.title as string,
    fileName: data.fileName as string,
    fileType: data.fileType as UploadedTest["fileType"],
    fileUrl: data.fileUrl as string | undefined,
    storagePath: data.storagePath as string | undefined,
    questions: (data.questions as ParsedOMRQuestion[]) || [],
    answerKey: data.answerKey as number[] | undefined,
    durationMinutes: (data.durationMinutes as number) ?? 180,
    questionCount: (data.questionCount as number) ?? 0,
    status: (data.status as UploadedTest["status"]) ?? "ready",
    progress: data.progress as UploadedTest["progress"],
    createdAt: parseDate(data.createdAt),
    updatedAt: data.updatedAt ? parseDate(data.updatedAt) : undefined,
  };
}

function normalizeTest(test: UploadedTest): UploadedTest {
  return {
    ...test,
    createdAt: parseDate(test.createdAt),
    updatedAt: test.updatedAt ? parseDate(test.updatedAt) : undefined,
  };
}

export async function createUploadedTest(
  payload: Omit<UploadedTest, "id" | "createdAt" | "status"> & {
    id?: string;
    questionCount?: number;
  }
): Promise<string> {
  const auth = getAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("You must be signed in to upload a test");
  if (payload.userId !== currentUser.uid) throw new Error("User ID mismatch");

  const count = payload.questionCount ?? payload.questions.length;

  if (!isFirebaseConfigured()) {
    const id = payload.id ?? `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    saveLocal({
      ...payload,
      id,
      questionCount: count,
      status: "ready",
      createdAt: new Date(),
    });
    return id;
  }

  await waitForAuthReady();
  await ensureUserProfile(currentUser);

  const { testId } = await tryServerPost<{ testId: string }>(
    "/api/uploaded-tests/create",
    {
      title: payload.title,
      fileName: payload.fileName,
      fileType: payload.fileType,
      fileUrl: payload.fileUrl,
      storagePath: payload.storagePath,
      questions: payload.questions,
      answerKey: payload.answerKey,
      durationMinutes: payload.durationMinutes,
      questionCount: count,
    },
    async () => {
      const db = getFirebaseDb();
      const ref = doc(collection(db, "uploaded_tests"));
      await setDoc(
        ref,
        stripUndefined({
          userId: payload.userId,
          title: payload.title,
          fileName: payload.fileName,
          fileType: payload.fileType,
          fileUrl: payload.fileUrl,
          storagePath: payload.storagePath,
          questions: payload.questions,
          answerKey: payload.answerKey,
          durationMinutes: payload.durationMinutes,
          questionCount: count,
          status: "ready",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      return { testId: ref.id };
    }
  );
  return testId;
}

export async function getUploadedTest(testId: string): Promise<UploadedTest | null> {
  if (testId.startsWith("local-")) {
    return listLocal().find((t) => t.id === testId) ?? null;
  }

  if (!isFirebaseConfigured()) return null;

  await waitForAuthReady();

  const { test } = await tryServerGet<{ test: UploadedTest | null }>(
    `/api/uploaded-tests/${testId}`,
    async () => {
      const snap = await getDoc(doc(getFirebaseDb(), "uploaded_tests", testId));
      if (!snap.exists()) return { test: null };
      return { test: mapDoc(snap.id, snap.data() as Record<string, unknown>) };
    }
  );
  return test ? normalizeTest(test) : null;
}

export async function listUploadedTests(userId: string, max = 10): Promise<UploadedTest[]> {
  if (!isFirebaseConfigured()) {
    return listLocal().filter((t) => t.userId === userId).slice(0, max);
  }

  await waitForAuthReady();

  const { tests } = await tryServerGet<{ tests: UploadedTest[] }>(
    `/api/uploaded-tests/list?max=${max}`,
    async () => {
      const q = query(
        collection(getFirebaseDb(), "uploaded_tests"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(max)
      );
      const snap = await getDocs(q);
      return { tests: snap.docs.map((d) => mapDoc(d.id, d.data() as Record<string, unknown>)) };
    }
  );
  return tests.map(normalizeTest);
}

export async function saveUploadedTestProgress(
  testId: string,
  answers: AnswerRecord[],
  currentIndex: number,
  timeRemainingSeconds: number
): Promise<void> {
  if (testId.startsWith("local-")) {
    const tests = listLocal();
    const idx = tests.findIndex((t) => t.id === testId);
    if (idx >= 0) {
      tests[idx] = {
        ...tests[idx],
        status: "in-progress",
        progress: { answers, currentIndex, timeRemainingSeconds },
      };
      localStorage.setItem(LOCAL_KEY, JSON.stringify(tests));
    }
    return;
  }

  if (!isCloudDocumentId(testId) || !isFirebaseConfigured()) return;

  await waitForAuthReady();

  await tryServerPost(
    "/api/uploaded-tests/progress",
    { testId, answers, currentIndex, timeRemainingSeconds },
    async () => {
      await updateDoc(doc(getFirebaseDb(), "uploaded_tests", testId), {
        status: "in-progress",
        progress: { answers, currentIndex, timeRemainingSeconds },
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    }
  );
}

export async function markUploadedTestCompleted(testId: string): Promise<void> {
  if (testId.startsWith("local-")) {
    const tests = listLocal();
    const idx = tests.findIndex((t) => t.id === testId);
    if (idx >= 0) {
      tests[idx].status = "completed";
      localStorage.setItem(LOCAL_KEY, JSON.stringify(tests));
    }
    return;
  }

  if (!isCloudDocumentId(testId) || !isFirebaseConfigured()) return;

  await waitForAuthReady();

  await tryServerPost(
    "/api/uploaded-tests/progress",
    { testId, complete: true },
    async () => {
      await updateDoc(doc(getFirebaseDb(), "uploaded_tests", testId), {
        status: "completed",
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    }
  );
}

export async function saveUploadedTestAnswerKey(
  testId: string,
  answerKey: number[]
): Promise<void> {
  if (testId.startsWith("local-")) {
    const tests = listLocal();
    const idx = tests.findIndex((t) => t.id === testId);
    if (idx >= 0) {
      tests[idx] = { ...tests[idx], answerKey };
      localStorage.setItem(LOCAL_KEY, JSON.stringify(tests));
    }
    return;
  }

  if (!isCloudDocumentId(testId) || !isFirebaseConfigured()) return;

  await waitForAuthReady();

  await tryServerPost(
    "/api/uploaded-tests/answer-key",
    { testId, answerKey },
    async () => {
      await updateDoc(doc(getFirebaseDb(), "uploaded_tests", testId), {
        answerKey,
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    }
  );
}
