import { getTodayDateString } from "@/lib/utils-core";
import { formatClockTime } from "@/lib/format-time";

const LOCAL_KEY = "examflow-daily-activity";

export interface DayQuestionLog {
  date: string;
  questionsSolved: number;
  questionsAttempted: number;
  correct: number;
  wrong: number;
  testsCompleted: number;
  lastUpdatedAt: string;
  lastUpdatedTime: string;
}

export interface ActivitySnapshot {
  today: DayQuestionLog;
  last7Days: DayQuestionLog[];
  totalSolvedToday: number;
  lastActivityTime: string;
}

function emptyDay(date: string): DayQuestionLog {
  return {
    date,
    questionsSolved: 0,
    questionsAttempted: 0,
    correct: 0,
    wrong: 0,
    testsCompleted: 0,
    lastUpdatedAt: new Date().toISOString(),
    lastUpdatedTime: formatClockTime(),
  };
}

export function getLocalActivityLog(): DayQuestionLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as DayQuestionLog[]) : [];
  } catch {
    return [];
  }
}

function saveLocalActivityLog(log: DayQuestionLog[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_KEY, JSON.stringify(log.slice(-60)));
}

export function recordLocalQuestionActivity(stats: {
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
}): DayQuestionLog {
  const today = getTodayDateString();
  const now = new Date();
  const log = getLocalActivityLog();
  const idx = log.findIndex((d) => d.date === today);
  const entry = idx >= 0 ? { ...log[idx] } : emptyDay(today);

  entry.questionsSolved += stats.total;
  entry.questionsAttempted += stats.attempted;
  entry.correct += stats.correct;
  entry.wrong += stats.wrong;
  entry.testsCompleted += 1;
  entry.lastUpdatedAt = now.toISOString();
  entry.lastUpdatedTime = formatClockTime(now);

  if (idx >= 0) log[idx] = entry;
  else log.push(entry);

  saveLocalActivityLog(log);
  return entry;
}

export function buildActivitySnapshot(
  cloudDays: DayQuestionLog[] = []
): ActivitySnapshot {
  const today = getTodayDateString();
  const local = getLocalActivityLog();
  const map = new Map<string, DayQuestionLog>();

  for (const d of cloudDays) map.set(d.date, d);
  for (const d of local) {
    const existing = map.get(d.date);
    if (!existing || d.questionsSolved > existing.questionsSolved) {
      map.set(d.date, d);
    }
  }

  const merged = Array.from(map.values()).sort((a, b) =>
    a.date < b.date ? -1 : 1
  );

  const todayEntry = merged.find((d) => d.date === today) ?? emptyDay(today);
  const last7 = merged.slice(-7);

  return {
    today: todayEntry,
    last7Days: last7,
    totalSolvedToday: todayEntry.questionsSolved,
    lastActivityTime: todayEntry.lastUpdatedTime,
  };
}

export async function recordQuestionActivityAfterTest(
  stats: {
    total: number;
    attempted: number;
    correct: number;
    wrong: number;
  },
  getAuthToken?: () => Promise<string | undefined>
): Promise<DayQuestionLog> {
  const entry = recordLocalQuestionActivity(stats);
  if (getAuthToken) {
    const token = await getAuthToken();
    await recordQuestionActivityCloud(stats, token);
  }
  return entry;
}

export async function recordQuestionActivityCloud(
  stats: {
    total: number;
    attempted: number;
    correct: number;
    wrong: number;
  },
  authToken?: string
): Promise<void> {
  if (!authToken) return;
  try {
    await fetch("/api/activity/record", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(stats),
    });
  } catch {
    // local log is fallback
  }
}
