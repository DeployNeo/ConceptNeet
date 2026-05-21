"use client";

import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Target, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardStats } from "@/types";

interface DailyQuestionTrackerProps {
  stats: DashboardStats;
}

export function DailyQuestionTracker({ stats }: DailyQuestionTrackerProps) {
  const chartData = stats.dailyQuestionLog.slice(-7).map((d) => ({
    label: d.date.slice(5),
    solved: d.questionsSolved,
    correct: d.correct,
  }));

  return (
    <Card className="glass mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Target className="h-5 w-5 text-primary" />
          Daily question tracker
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="rounded-xl bg-primary/10 p-4 border border-primary/20">
            <p className="text-xs text-muted-foreground">Solved today</p>
            <p className="text-2xl font-bold text-primary">{stats.questionsSolvedToday}</p>
          </div>
          <div className="rounded-xl bg-muted/40 p-4 border border-border/50">
            <p className="text-xs text-muted-foreground">Attempted today</p>
            <p className="text-2xl font-bold">{stats.questionsAttemptedToday}</p>
          </div>
          <div className="rounded-xl bg-emerald-500/10 p-4 border border-emerald-500/20">
            <p className="text-xs text-muted-foreground">Correct today</p>
            <p className="text-2xl font-bold text-emerald-500">{stats.correctToday}</p>
          </div>
          <div className="rounded-xl bg-muted/40 p-4 border border-border/50 flex flex-col justify-center">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" /> Last activity
            </p>
            <p className="text-lg font-mono font-semibold">{stats.lastActivityTime}</p>
          </div>
        </div>

        {chartData.length > 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="solved" name="Questions" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-8">
            Complete a test to start tracking daily questions.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
