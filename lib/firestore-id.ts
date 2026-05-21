/** True when testId is a Firestore document id (not a local fallback id). */
export function isCloudDocumentId(id: string | null | undefined): boolean {
  if (!id) return false;
  return !id.startsWith("test-") && !id.startsWith("local-");
}
