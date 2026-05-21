import type { Question } from "@/types";

const KEY = "neetace-bookmarks";

export function getBookmarks(): Question[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Question[]) : [];
  } catch {
    return [];
  }
}

export function isBookmarked(questionId: string): boolean {
  return getBookmarks().some((q) => q.id === questionId);
}

export function toggleBookmark(question: Question): boolean {
  const list = getBookmarks();
  const idx = list.findIndex((q) => q.id === question.id);
  if (idx >= 0) {
    list.splice(idx, 1);
    localStorage.setItem(KEY, JSON.stringify(list));
    return false;
  }
  list.unshift(question);
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
  return true;
}
