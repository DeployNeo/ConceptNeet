"use client";

import { getFirebaseAuth } from "@/firebase/config";

export async function getAuthHeaders(): Promise<HeadersInit> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) throw new Error("You must be signed in");
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export class ApiError extends Error {
  code?: string;
  status: number;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const DEFAULT_TIMEOUT_MS = 30_000;

async function fetchWithAuth<T>(
  path: string,
  init: RequestInit & { method: string }
): Promise<T> {
  const headers = await getAuthHeaders();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const res = await fetch(path, {
      ...init,
      headers: { ...headers, ...init.headers },
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(
        (data as { error?: string }).error || res.statusText,
        res.status,
        (data as { code?: string }).code
      );
    }
    return data as T;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError("Request timed out", 408);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return fetchWithAuth<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function apiGet<T>(path: string): Promise<T> {
  return fetchWithAuth<T>(path, { method: "GET" });
}

/** Use server API on Vercel/production; local dev uses Firestore listeners unless forced. */
export function shouldUseServerApi(): boolean {
  if (typeof window === "undefined") return false;
  if (process.env.NEXT_PUBLIC_USE_SERVER_API === "false") return false;
  if (process.env.NEXT_PUBLIC_USE_SERVER_API === "true") return true;
  return (
    window.location.hostname.includes("vercel.app") ||
    !window.location.hostname.includes("localhost")
  );
}
