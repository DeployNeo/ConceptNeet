"use client";

import { cn } from "@/lib/utils";
import type { QuestionStatus } from "@/types";

const statusColors: Record<QuestionStatus, string> = {
  "not-visited": "bg-muted/50 text-muted-foreground border-border",
  "not-answered": "bg-red-500/20 text-red-400 border-red-500/40",
  answered: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
  marked: "bg-amber-500/20 text-amber-400 border-amber-500/40",
  "answered-marked": "bg-violet-500/20 text-violet-400 border-violet-500/40",
};

interface QuestionPaletteProps {
  total: number;
  currentIndex: number;
  getStatus: (index: number) => QuestionStatus;
  onSelect: (index: number) => void;
}

export function QuestionPalette({
  total,
  currentIndex,
  getStatus,
  onSelect,
}: QuestionPaletteProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">Question Palette</p>
      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-5 gap-1.5 max-h-[280px] overflow-y-auto pr-1">
        {Array.from({ length: total }).map((_, i) => {
          const status = getStatus(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelect(i)}
              className={cn(
                "h-8 w-8 rounded-md text-xs font-medium border transition-all hover:scale-105",
                statusColors[status],
                currentIndex === i && "ring-2 ring-primary ring-offset-1 ring-offset-background"
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-1 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded bg-emerald-500/40" /> Answered
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded bg-amber-500/40" /> Marked
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded bg-red-500/40" /> Not Answered
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded bg-muted" /> Not Visited
        </span>
      </div>
    </div>
  );
}
