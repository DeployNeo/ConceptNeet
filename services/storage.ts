import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getFirebaseStorage, isFirebaseConfigured } from "@/firebase/config";
import { waitForAuthReady } from "@/lib/firebase-auth-ready";

export async function uploadExamFile(
  userId: string,
  file: File,
  testId: string
): Promise<{ storagePath: string; fileUrl: string }> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase Storage is not configured");
  }

  await waitForAuthReady();
  const auth = getAuth();
  if (!auth.currentUser || auth.currentUser.uid !== userId) {
    throw new Error("You must be signed in to upload files");
  }

  const ext = file.name.split(".").pop() || "bin";
  const storagePath = `uploads/${userId}/${testId}.${ext}`;
  const storageRef = ref(getFirebaseStorage(), storagePath);
  const contentType =
    file.type ||
    (ext === "pdf"
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.wordprocessingml.document");

  try {
    await uploadBytes(storageRef, file, { contentType });
    const fileUrl = await getDownloadURL(storageRef);
    return { storagePath, fileUrl };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed";
    if (msg.includes("permission") || msg.includes("unauthorized")) {
      throw new Error(
        "Storage permission denied. Deploy storage rules: firebase deploy --only storage"
      );
    }
    throw err;
  }
}
