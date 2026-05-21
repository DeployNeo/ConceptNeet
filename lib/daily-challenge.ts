export function getDailyChallengeLabel(): string {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}
