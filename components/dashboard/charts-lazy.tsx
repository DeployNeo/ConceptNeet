"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const ChartSkeleton = () => <Skeleton className="h-[280px] w-full rounded-xl" />;

export const ProgressChartLazy = dynamic(
  () => import("@/components/dashboard/progress-chart").then((m) => m.ProgressChart),
  { loading: () => <ChartSkeleton />, ssr: false }
);

export const SubjectAccuracyChartLazy = dynamic(
  () =>
    import("@/components/dashboard/progress-chart").then((m) => m.SubjectAccuracyChart),
  { loading: () => <ChartSkeleton />, ssr: false }
);
