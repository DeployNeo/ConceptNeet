"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isBookmarked, toggleBookmark } from "@/lib/bookmarks";
import type { Question } from "@/types";
import { cn } from "@/lib/utils";

export function BookmarkButton({ question }: { question: Question }) {
  const [saved, setSaved] = useState(() => isBookmarked(question.id));

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="shrink-0"
      onClick={() => setSaved(toggleBookmark(question))}
      aria-label={saved ? "Remove bookmark" : "Bookmark question"}
    >
      <Bookmark className={cn("h-4 w-4", saved && "fill-primary text-primary")} />
    </Button>
  );
}
