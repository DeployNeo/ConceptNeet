"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getBookmarks } from "@/lib/bookmarks";
import type { Question } from "@/types";
import { ScientificText } from "@/components/ui/scientific-text";

function BookmarksContent() {
  const [items, setItems] = useState<Question[]>([]);

  useEffect(() => {
    setItems(getBookmarks());
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-2xl font-bold flex items-center gap-2 mb-6">
        <Bookmark className="h-7 w-7 text-primary" />
        Saved Questions
      </h1>
      {items.length === 0 ? (
        <Card className="glass p-8 text-center text-muted-foreground">
          No bookmarks yet. Save questions from the AI generator.
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((q, i) => (
            <Card key={q.id}>
              <CardContent className="p-4">
                <div className="flex gap-2 mb-2">
                  <Badge variant="outline">{q.subject}</Badge>
                  {q.topic && <Badge variant="secondary">{q.topic}</Badge>}
                </div>
                <div className="font-medium">
                  <span>Q{i + 1}. </span>
                  <ScientificText content={q.text} className="inline" />
                </div>
                <div className="text-sm text-muted-foreground mt-2 line-clamp-3">
                  <ScientificText content={q.explanation} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <Link href="/dashboard" className="text-primary text-sm mt-6 inline-block hover:underline">
        ← Dashboard
      </Link>
    </div>
  );
}

export default function BookmarksPage() {
  return (
    <ProtectedRoute>
      <BookmarksContent />
    </ProtectedRoute>
  );
}
