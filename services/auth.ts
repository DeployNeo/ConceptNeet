import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "@/firebase/config";
import { stripUndefined } from "@/lib/firestore-utils";
import { getTodayDateString } from "@/lib/utils-core";
import { apiPost, ApiError, shouldUseServerApi } from "@/lib/api-client";
import type { UserProfile } from "@/types";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
googleProvider.addScope("email");
googleProvider.addScope("profile");

async function ensureUserProfileClient(user: User, displayName?: string): Promise<void> {
  const db = getFirebaseDb();
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;

  await setDoc(
    ref,
    stripUndefined({
      uid: user.uid,
      email: user.email || "",
      displayName: displayName || user.displayName || "ExamFlow Student",
      ...(user.photoURL ? { photoURL: user.photoURL } : {}),
      createdAt: serverTimestamp(),
      streak: 1,
      lastActiveDate: getTodayDateString(),
      totalTests: 0,
      accuracy: 0,
    })
  );
}

export async function ensureUserProfile(user: User, displayName?: string): Promise<void> {
  if (!isFirebaseConfigured()) return;

  if (shouldUseServerApi()) {
    try {
      await apiPost("/api/user/bootstrap", {});
      return;
    } catch (err) {
      if (!(err instanceof ApiError && err.code === "ADMIN_NOT_CONFIGURED")) {
        throw err;
      }
    }
  }

  await ensureUserProfileClient(user, displayName);
}

export async function signUp(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const auth = getFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName });
  await ensureUserProfile(credential.user, displayName);
  return credential.user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserProfile(credential.user);
  return credential.user;
}

/** Use redirect on production hosts (Vercel/custom domain); popup on localhost. */
export function shouldUseGoogleRedirect(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    return process.env.NEXT_PUBLIC_USE_GOOGLE_REDIRECT === "true";
  }
  return true;
}

export async function signInWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  if (shouldUseGoogleRedirect()) {
    await signInWithRedirect(auth, googleProvider);
    throw new Error("REDIRECT_IN_PROGRESS");
  }
  const credential = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(
    credential.user,
    credential.user.displayName || "ExamFlow Student"
  );
  return credential.user;
}

export async function completeGoogleRedirectSignIn(): Promise<User | null> {
  const auth = getFirebaseAuth();
  try {
    const credential = await getRedirectResult(auth);
    if (!credential?.user) return null;
    await ensureUserProfile(
      credential.user,
      credential.user.displayName || "ExamFlow Student"
    );
    return credential.user;
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "auth/no-auth-event") return null;
    throw err;
  }
}

export async function resetPassword(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email);
}

export async function logOut(): Promise<void> {
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured()) return null;
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    uid: data.uid,
    email: data.email,
    displayName: data.displayName,
    photoURL: data.photoURL,
    createdAt: data.createdAt?.toDate?.() || new Date(),
    streak: data.streak ?? 0,
    lastActiveDate: data.lastActiveDate,
    totalTests: data.totalTests ?? 0,
    accuracy: data.accuracy ?? 0,
  };
}
