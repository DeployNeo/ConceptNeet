import type { Question, Subject } from "@/types";

const MAX_RECENT = 120;

export type TestVariant = "standard" | "daily" | "rapid";

function recentKey(variant: TestVariant): string {
  return `examflow-recent-${variant}`;
}

function getBaseId(id: string): string {
  const match = id.match(/^(phy|chem|bio)-\d+/);
  if (match) return match[0];
  const aiMatch = id.match(/^ai-[a-z]+-/);
  if (aiMatch) return id;
  return id.slice(0, 48);
}

function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(parts: string[]): number {
  const str = parts.join("|");
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getRecentQuestionBaseIds(variant: TestVariant = "standard"): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(recentKey(variant));
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(list);
  } catch {
    return new Set();
  }
}

export function markQuestionsAsUsed(
  questions: Question[],
  variant: TestVariant = "standard"
): void {
  if (typeof window === "undefined") return;
  const recent = getRecentQuestionBaseIds(variant);
  questions.forEach((q) => recent.add(getBaseId(q.id)));
  const arr = Array.from(recent).slice(-MAX_RECENT);
  localStorage.setItem(recentKey(variant), JSON.stringify(arr));
}

export function pickQuestions(
  pool: Question[],
  count: number,
  options: {
    userId?: string;
    variant?: TestVariant;
    subject?: Subject;
    sessionSalt?: string;
  }
): Question[] {
  const { userId, variant = "standard", subject, sessionSalt } = options;
  const salt = sessionSalt ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  let filtered = [...pool];
  if (subject) {
    filtered = filtered.filter((q) => q.subject === subject);
  }

  const recent = getRecentQuestionBaseIds(variant);
  const fresh = filtered.filter((q) => !recent.has(getBaseId(q.id)));
  const stale = filtered.filter((q) => recent.has(getBaseId(q.id)));

  const rand = mulberry32(
    hashSeed([userId ?? "guest", variant, subject ?? "all", salt, String(count)])
  );

  let ordered = [...shuffle(fresh, rand), ...shuffle(stale, rand)];

  if (ordered.length < count) {
    ordered = shuffle([...filtered, ...shuffle(filtered, rand)], rand);
  }

  const seen = new Set<string>();
  const picked: Question[] = [];

  for (const q of ordered) {
    const base = getBaseId(q.id);
    if (seen.has(base)) continue;
    seen.add(base);
    picked.push({
      ...q,
      id: `${base}-${variant}-${salt}-${picked.length}`,
    });
    if (picked.length >= count) break;
  }

  return picked.slice(0, count);
}
