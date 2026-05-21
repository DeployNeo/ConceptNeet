"use client";

import { useEffect, useState, useCallback } from "react";
import { doc, onSnapshot, collection, query, where, orderBy, limit } from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "@/firebase/config";
import { getLocalResults } from "@/services/analytics";
import { buildActivitySnapshot } from "@/lib/daily-activity";
import { apiGet, ApiError, shouldUseServerApi } from "@/lib/api-client";
import type { DashboardStats, Subject, TestType } from "@/types";

const DEFAULT_SUBJECT_ACCURACY: Record<Subject, number> = {
  Physics: 0,
  Chemistry: 0,
  Biology: 0,
};

export function useLiveDashboard(userId: string | undefined) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const buildFromSnapshots = useCallback(
    (
      userData: Record<string, unknown> | null,
      analyticsData: Record<string, unknown> | null,
      results: DashboardStats["recentScores"]
    ): DashboardStats => {
      const subjectAccuracy = {
        ...DEFAULT_SUBJECT_ACCURACY,
        ...((analyticsData?.subjectAccuracy as Record<Subject, number>) || {}),
      };

      const recentScores =
        results.length > 0
          ? results
          : getLocalResults().map((r) => ({
              date: r.completedAt.split("T")[0],
              score: r.score,
              type: r.type,
              percentage: r.accuracy,
            }));

      const lastPercentage =
        recentScores[0]?.percentage ?? (userData?.accuracy as number) ?? 0;

      const cloudDays = (
        (analyticsData?.dailyQuestionLog as Array<Record<string, unknown>>) || []
      ).map((d) => ({
        date: String(d.date ?? ""),
        questionsSolved: Number(d.questionsSolved ?? 0),
        questionsAttempted: Number(d.questionsAttempted ?? 0),
        correct: Number(d.correct ?? 0),
        wrong: Number(d.wrong ?? 0),
        testsCompleted: Number(d.testsCompleted ?? 0),
        lastUpdatedAt: String(d.lastUpdatedAt ?? ""),
        lastUpdatedTime: String(d.lastUpdatedTime ?? "—"),
      }));
      const activity = buildActivitySnapshot(cloudDays);

      return {
        totalTests: (userData?.totalTests as number) ?? recentScores.length,
        accuracy: (userData?.accuracy as number) ?? 0,
        percentage: lastPercentage,
        weakSubjects: (analyticsData?.weakSubjects as Subject[]) || ["Chemistry"],
        weakTopics: (analyticsData?.weakTopics as string[]) || [],
        recentScores: recentScores.slice(0, 5),
        streak: (userData?.streak as number) ?? 1,
        subjectAccuracy,
        studyTimeMinutes: (analyticsData?.totalStudyMinutes as number) ?? 0,
        rankPercentile: Math.min(
          99,
          Math.max(1, Math.round(lastPercentage * 0.85))
        ),
        questionsSolvedToday: activity.totalSolvedToday,
        questionsAttemptedToday: activity.today.questionsAttempted,
        correctToday: activity.today.correct,
        lastActivityTime: activity.lastActivityTime,
        dailyQuestionLog: activity.last7Days,
      };
    },
    []
  );

  useEffect(() => {
    if (!userId || !isFirebaseConfigured()) {
      setError(null);
      const local = getLocalResults();
      setStats({
        totalTests: local.length,
        accuracy: local.length
          ? Math.round(local.reduce((s, r) => s + r.accuracy, 0) / local.length)
          : 0,
        percentage: local[0]?.accuracy ?? 0,
        weakSubjects: ["Chemistry"],
        weakTopics: [],
        recentScores: local.slice(0, 5).map((r) => ({
          date: r.completedAt.split("T")[0],
          score: r.score,
          type: r.type,
          percentage: r.accuracy,
        })),
        streak: 1,
        subjectAccuracy: DEFAULT_SUBJECT_ACCURACY,
        studyTimeMinutes: 0,
        rankPercentile: 1,
        questionsSolvedToday: 0,
        questionsAttemptedToday: 0,
        correctToday: 0,
        lastActivityTime: "—",
        dailyQuestionLog: [],
      });
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadFromApi = async () => {
      try {
        const data = await apiGet<DashboardStats>("/api/dashboard");
        if (!cancelled) {
          setStats(data);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && (err.status === 503 || err.code === "ADMIN_NOT_CONFIGURED")) {
            setError("Server sync unavailable — using local data");
          } else {
            setError(err instanceof Error ? err.message : "Dashboard sync failed");
          }
          setLoading(false);
        }
      }
    };

    if (shouldUseServerApi()) {
      loadFromApi();
      const interval = setInterval(loadFromApi, 10000);
      return () => {
        cancelled = true;
        clearInterval(interval);
      };
    }

    const db = getFirebaseDb();
    let userData: Record<string, unknown> | null = null;
    let analyticsData: Record<string, unknown> | null = null;
    let recentResults: DashboardStats["recentScores"] = [];

    const merge = () => {
      setStats(buildFromSnapshots(userData, analyticsData, recentResults));
      setLoading(false);
    };

    const unsubUser = onSnapshot(
      doc(db, "users", userId),
      (snap) => {
        userData = snap.exists() ? snap.data() : null;
        merge();
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubAnalytics = onSnapshot(
      doc(db, "analytics", userId),
      (snap) => {
        analyticsData = snap.exists() ? snap.data() : null;
        merge();
      },
      () => merge()
    );

    const resultsQuery = query(
      collection(db, "results"),
      where("userId", "==", userId),
      orderBy("completedAt", "desc"),
      limit(5)
    );

    const mapResultScores = (
      snap: import("firebase/firestore").QuerySnapshot
    ): DashboardStats["recentScores"] =>
      snap.docs
        .map((d) => {
          const data = d.data();
          const completedAt = data.completedAt?.toDate?.() as Date | undefined;
          return {
            date:
              completedAt?.toISOString?.().split("T")[0] ||
              new Date().toISOString().split("T")[0],
            score: data.score ?? 0,
            type: data.type as TestType,
            percentage: data.percentage ?? data.accuracy ?? 0,
            _time: completedAt?.getTime() ?? 0,
          };
        })
        .sort((a, b) => b._time - a._time)
        .slice(0, 5)
        .map(({ _time: _t, ...r }) => r);

    const unsubResults = onSnapshot(
      resultsQuery,
      (snap) => {
        recentResults = mapResultScores(snap);
        merge();
      },
      () => {
        const fallback = query(
          collection(db, "results"),
          where("userId", "==", userId),
          limit(20)
        );
        onSnapshot(
          fallback,
          (snap) => {
            recentResults = mapResultScores(snap);
            merge();
          },
          (err) => {
            setError(err.message);
            merge();
          }
        );
      }
    );

    return () => {
      unsubUser();
      unsubAnalytics();
      unsubResults();
    };
  }, [userId, buildFromSnapshots]);

  return { stats, loading, error };
}
