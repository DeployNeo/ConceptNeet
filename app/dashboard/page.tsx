"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  BookOpen,
  FlaskConical,
  Dna,
  Zap,
  Bookmark,
  History,
  Upload,
  Sparkles,
  Target,
  Flame,
  TrendingUp,
  Trophy,
  Clock,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { StatCard } from "@/components/dashboard/stat-card";
import { TestCard } from "@/components/dashboard/test-card";
import {
  ProgressChartLazy,
  SubjectAccuracyChartLazy,
} from "@/components/dashboard/charts-lazy";
import { DailyChallengeCard } from "@/components/features/daily-challenge-card";
import { UploadedTestsList } from "@/components/dashboard/uploaded-tests-list";
import { DailyQuestionTracker } from "@/components/dashboard/daily-question-tracker";
import { buildTestStartUrl } from "@/lib/test-url";
import { useAuthStore } from "@/store/authStore";
import { useLiveDashboard } from "@/hooks/useLiveDashboard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

function DashboardContent() {
  const { user, profile } = useAuthStore();
  const { stats, loading, error } = useLiveDashboard(user?.uid);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const s = stats ?? {
    totalTests: 0,
    accuracy: 0,
    percentage: 0,
    weakSubjects: ["Chemistry"],
    weakTopics: [],
    recentScores: [],
    streak: 1,
    subjectAccuracy: { Physics: 0, Chemistry: 0, Biology: 0 },
    studyTimeMinutes: 0,
    rankPercentile: 1,
    questionsSolvedToday: 0,
    questionsAttemptedToday: 0,
    correctToday: 0,
    lastActivityTime: "—",
    dailyQuestionLog: [],
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-wrap items-start justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold">
            Welcome back, {profile?.displayName?.split(" ")[0] || "Student"} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Smart Exams. Smarter Analysis.
          </p>
        </div>
        <Badge variant="success" className="animate-pulse">
          Live sync active
        </Badge>
      </motion.div>

      {error && (
        <p className="text-destructive text-sm mb-4">
          Sync issue: {error}. On Vercel, set FIREBASE_ADMIN_* env vars (see VERCEL.md) and add
          your domain to Firebase Authorized domains.
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard
          title="Tests Taken"
          value={s.totalTests}
          icon={BookOpen}
          gradient="from-violet-500/20 to-purple-500/20"
          delay={0}
        />
        <StatCard
          title="Accuracy"
          value={`${s.accuracy}%`}
          subtitle={`Score %: ${s.percentage}`}
          icon={Target}
          gradient="from-blue-500/20 to-cyan-500/20"
          delay={0.1}
        />
        <StatCard
          title="Daily Streak"
          value={`${s.streak} 🔥`}
          icon={Flame}
          gradient="from-orange-500/20 to-red-500/20"
          delay={0.2}
        />
        <StatCard
          title="Est. Rank %ile"
          value={`${s.rankPercentile}%`}
          icon={Trophy}
          gradient="from-amber-500/20 to-yellow-500/20"
          delay={0.3}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Weak Subject"
          value={s.weakSubjects[0] || "—"}
          icon={TrendingUp}
          gradient="from-pink-500/20 to-rose-500/20"
          delay={0}
        />
        <StatCard
          title="Study Time"
          value={`${s.studyTimeMinutes}m`}
          icon={Clock}
          gradient="from-slate-500/20 to-zinc-500/20"
          delay={0.1}
        />
      </div>

      <DailyQuestionTracker stats={s} />

      {s.weakTopics.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground w-full">Weak topics:</span>
          {s.weakTopics.map((t) => (
            <Badge key={t} variant="warning">
              {t}
            </Badge>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <TestCard
          title="AI Generator"
          description="Create custom MCQ tests"
          href="/generate"
          icon={Sparkles}
          badge="Mode 1"
          gradient="from-violet-600 to-indigo-600"
          delay={0}
        />
        <TestCard
          title="PDF OMR Upload"
          description="Upload paper · split-view exam"
          href="/upload"
          icon={Upload}
          badge="Mode 2"
          gradient="from-blue-600 to-cyan-600"
          delay={0.05}
        />
        <DailyChallengeCard />
        <TestCard
          title="Rapid Fire"
          description="10 questions · 15 min"
          href={buildTestStartUrl("revision", { rapid: true })}
          icon={Zap}
          badge="Speed"
          gradient="from-rose-600 to-orange-600"
          delay={0}
        />
        <TestCard
          title="Bookmarks"
          description="Saved difficult questions"
          href="/bookmarks"
          icon={Bookmark}
          gradient="from-indigo-600 to-violet-600"
          delay={0.1}
        />
      </div>

      {user?.uid && <UploadedTestsList userId={user.uid} />}

      <h2 className="text-xl font-semibold mb-4">CBT Mock Tests</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <TestCard
          title="Full Mock Test"
          description="45 questions · 3 hours · All subjects"
          href={buildTestStartUrl("full")}
          icon={BookOpen}
          badge="NEET Pattern"
          gradient="from-violet-600 to-purple-600"
          delay={0}
        />
        <TestCard
          title="Physics Test"
          description="15 questions · 60 min"
          href={buildTestStartUrl("subject", { subject: "Physics" })}
          icon={Zap}
          gradient="from-blue-600 to-cyan-600"
          delay={0.1}
        />
        <TestCard
          title="Chemistry Test"
          description="15 questions · 60 min"
          href={buildTestStartUrl("subject", { subject: "Chemistry" })}
          icon={FlaskConical}
          gradient="from-emerald-600 to-teal-600"
          delay={0.2}
        />
        <TestCard
          title="Biology Test"
          description="15 questions · 60 min"
          href={buildTestStartUrl("subject", { subject: "Biology" })}
          icon={Dna}
          gradient="from-pink-600 to-rose-600"
          delay={0.3}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <TestCard
          title="Quick Revision"
          description="10 questions · 30 min"
          href={buildTestStartUrl("revision")}
          icon={Zap}
          badge="Fast"
          gradient="from-amber-600 to-orange-600"
          delay={0}
        />
        <TestCard
          title="Previous Results"
          description="View past performances"
          href="/results"
          icon={History}
          gradient="from-slate-600 to-zinc-600"
          delay={0.1}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProgressChartLazy
          data={s.recentScores.map((r) => ({
            date: r.date.slice(5),
            score: r.score,
          }))}
        />
        <SubjectAccuracyChartLazy
          data={(["Physics", "Chemistry", "Biology"] as const).map((subject) => ({
            subject,
            accuracy: s.subjectAccuracy[subject] ?? 0,
          }))}
        />
      </div>

      <div className="mt-8 flex justify-center">
        <Button variant="gradient" asChild>
          <Link href="/generate">
            <Zap className="h-4 w-4 mr-2" /> Generate AI Questions
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
