"use client";

import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Trophy, Target, XCircle, CheckCircle, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { TestResult } from "@/types";

const PIE_COLORS = ["#22c55e", "#ef4444", "#6b7280"];

interface ResultsViewProps {
  result: TestResult;
}

export function ResultsView({ result }: ResultsViewProps) {
  const pieData = [
    { name: "Correct", value: result.correct },
    { name: "Wrong", value: result.wrong },
    { name: "Unanswered", value: result.unanswered },
  ];

  const barData = result.subjectBreakdown.map((b) => ({
    subject: b.subject,
    accuracy: b.accuracy,
    correct: b.correct,
    total: b.total,
  }));

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-8"
      >
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-hero-gradient mb-4 shadow-xl">
          <Trophy className="h-10 w-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold">Test Complete!</h1>
        <p className="text-muted-foreground mt-2">
          {result.type === "full" ? "Full Mock Test" : result.type === "subject" ? `${result.subject} Test` : "Quick Revision"}
        </p>
        <div className="mt-4 inline-flex items-baseline gap-2">
          <span className="text-5xl font-bold bg-hero-gradient bg-clip-text text-transparent">
            {result.score}
          </span>
          <span className="text-xl text-muted-foreground">/ {result.maxScore}</span>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Accuracy", value: `${result.accuracy}%`, icon: Target, color: "text-blue-400" },
          { label: "Correct", value: result.correct, icon: CheckCircle, color: "text-emerald-400" },
          { label: "Wrong", value: result.wrong, icon: XCircle, color: "text-red-400" },
          { label: "Skipped", value: result.unanswered, icon: AlertTriangle, color: "text-amber-400" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <stat.icon className={`h-8 w-8 ${stat.color}`} />
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Answer Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Subject-wise Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="accuracy" fill="hsl(262 83% 58%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {result.weakTopics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Weak Topics</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {result.weakTopics.map((topic) => (
              <Badge key={topic} variant="warning">
                {topic}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Subject Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {result.subjectBreakdown.map((b) => (
            <div key={b.subject} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{b.subject}</span>
                <span className="text-muted-foreground">
                  {b.correct}/{b.total} correct ({b.accuracy}%)
                </span>
              </div>
              <Progress value={b.accuracy} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
