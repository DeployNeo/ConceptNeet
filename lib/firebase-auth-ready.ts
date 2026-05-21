import { getFirebaseAuth } from "@/firebase/config";

/** Ensures the Firebase Auth session is active before Firestore writes. */
export async function waitForAuthReady(): Promise<string> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("You must be signed in");
  }
  await user.getIdToken();
  return user.uid;
}
