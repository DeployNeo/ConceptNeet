"use client";

import { motion } from "framer-motion";
import { Flag, Send, Clock, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { formatTime } from "@/lib/format-time";
import type { QuestionStatus } from "@/types";

const LABELS = ["A", "B", "C", "D"];

interface OmrPanelProps {
  total: number;
  currentIndex: number;
  selectedOption: number | null;
  isMarked: boolean;
  timeRemainingSeconds: number;
  getStatus: (index: number) => QuestionStatus;
  onSelect: (option: number) => void;
  onToggleMark: () => void;
  onJump: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
  saveHint?: string;
}

const statusColors: Record<QuestionStatus, string> = {
  "not-visited": "bg-muted text-muted-foreground",
  "not-answered": "bg-amber-500/20 text-amber-600 border-amber-500/40",
  answered: "bg-emerald-500/20 text-emerald-600 border-emerald-500/40",
  marked: "bg-violet-500/20 text-violet-600 border-violet-500/40",
  "answered-marked": "bg-blue-500/20 text-blue-600 border-blue-500/40",
};

export function OmrPanel({
  total,
  currentIndex,
  selectedOption,
  isMarked,
  timeRemainingSeconds,
  getStatus,
  onSelect,
  onToggleMark,
  onJump,
  onPrev,
  onNext,
  onSubmit,
  saveHint = "Auto-save on",
}: OmrPanelProps) {
  const qNum = currentIndex + 1;

  return (
    <div className="flex flex-col h-full glass rounded-xl overflow-hidden">
      <div className="flex items-center justify-between p-3 border-b border-border/50">
        <div>
          <h2 className="font-semibold text-lg">OMR Panel</h2>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Check className="h-3 w-3 text-emerald-500" /> {saveHint}
          </p>
        </div>
        <Badge variant="outline" className="gap-1 font-mono">
          <Clock className="h-3 w-3" />
          {formatTime(timeRemainingSeconds)}
        </Badge>
      </div>

      <div className="p-4 border-b border-border/50">
        <div className="flex items-center justify-between mb-3">
          <p className="text-3xl font-bold text-primary">Q{qNum}</p>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9"
              disabled={currentIndex <= 0}
              onClick={onPrev}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9"
              disabled={currentIndex >= total - 1}
              onClick={onNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Tap A/B/C/D while reading question {qNum} on the PDF. Keys: 1–4 or A–D
        </p>
        <div className="grid grid-cols-2 gap-3">
          {LABELS.map((label, idx) => (
            <motion.button
              key={label}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(idx)}
              className={cn(
                "relative flex items-center justify-center gap-2 rounded-xl border-2 py-4 font-semibold transition-all",
                selectedOption === idx
                  ? "border-primary bg-primary/20 text-primary shadow-lg shadow-primary/20"
                  : "border-border/60 hover:border-primary/40 hover:bg-muted/50"
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm",
                  selectedOption === idx ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"
                )}
              >
                {label}
              </span>
            </motion.button>
          ))}
        </div>
        <Button
          variant={isMarked ? "default" : "outline"}
          size="sm"
          className="w-full mt-3 gap-1"
          onClick={onToggleMark}
        >
          <Flag className="h-4 w-4" />
          {isMarked ? "Marked for review" : "Mark for review"}
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-3">
        <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">Question palette</p>
        <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
          {Array.from({ length: total }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onJump(i)}
              className={cn(
                "h-9 rounded-md border text-xs font-medium transition-all",
                statusColors[getStatus(i)],
                i === currentIndex && "ring-2 ring-primary ring-offset-1 ring-offset-background"
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 border-t border-border/50">
        <Button variant="gradient" className="w-full gap-2" onClick={onSubmit}>
          <Send className="h-4 w-4" /> Finish & add answer key
        </Button>
      </div>
    </div>
  );
}
