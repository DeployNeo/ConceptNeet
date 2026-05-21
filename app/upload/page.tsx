"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Upload, FileText, Loader2, BookOpen } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/hooks/use-toast";
import { fileToBlobUrl } from "@/lib/document-parser";
import { buildOmrSlots } from "@/lib/omr-questions";
import { createUploadedTest } from "@/services/uploaded-tests";
import { uploadExamFile } from "@/services/storage";
import { isFirebaseConfigured } from "@/firebase/config";
import { startOmrSession } from "@/lib/start-omr";
import { cn } from "@/lib/cn";

const QUESTION_PRESETS = [10, 20, 45, 90, 180];

function UploadContent() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuthStore();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(180);
  const [questionCount, setQuestionCount] = useState(45);
  const [customCount, setCustomCount] = useState("");
  const [saving, setSaving] = useState(false);

  const effectiveCount = customCount
    ? Math.min(300, Math.max(1, parseInt(customCount, 10) || 45))
    : questionCount;

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf") && f.type !== "application/pdf") {
      toast({
        title: "PDF only",
        description: "Upload a PDF question paper for split-view OMR.",
        variant: "destructive",
      });
      return;
    }
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
  };

  const handleStart = async () => {
    if (!user || !file) return;
    setSaving(true);
    try {
      const blobUrl = fileToBlobUrl(file);
      let fileUrl = blobUrl;
      let storagePath: string | undefined;

      const tempId = `pending-${Date.now()}`;
      if (isFirebaseConfigured()) {
        try {
          const uploaded = await uploadExamFile(user.uid, file, tempId);
          fileUrl = uploaded.fileUrl;
          storagePath = uploaded.storagePath;
        } catch {
          // local blob URL works for same-session PDF view
        }
      }

      const slots = buildOmrSlots(effectiveCount);

      const testId = await createUploadedTest({
        userId: user.uid,
        title: title || file.name,
        fileName: file.name,
        fileType: "pdf",
        fileUrl,
        storagePath,
        questions: slots,
        durationMinutes: duration,
        questionCount: effectiveCount,
      });

      const uploaded = {
        id: testId,
        userId: user.uid,
        title: title || file.name,
        fileName: file.name,
        fileType: "pdf" as const,
        fileUrl,
        storagePath,
        questions: slots,
        durationMinutes: duration,
        questionCount: effectiveCount,
        status: "ready" as const,
        createdAt: new Date(),
      };

      startOmrSession(uploaded, fileUrl);
      router.push(`/omr/${testId}`);
    } catch (e) {
      toast({
        title: "Could not start OMR",
        description: e instanceof Error ? e.message : "Try again",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold">PDF OMR Mode</h1>
        <p className="text-muted-foreground mt-1">
          Upload your question paper PDF — read questions from the PDF while marking A/B/C/D on
          the side. Add the answer key after you finish for accurate scoring.
        </p>
      </motion.div>

      <Card className="glass mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" /> Question paper (PDF)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="paper">PDF file</Label>
            <Input
              id="paper"
              type="file"
              accept=".pdf,application/pdf"
              className="mt-2"
              onChange={onFileChange}
            />
            {file && (
              <p className="text-sm text-emerald-600 mt-2 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                {file.name} — opens directly in exam view (no text extraction)
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="glass mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4" /> Number of questions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            How many MCQs are on this paper? The OMR panel will show Q1 through Q
            {effectiveCount} with A/B/C/D buttons.
          </p>
          <div className="flex flex-wrap gap-2">
            {QUESTION_PRESETS.map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={questionCount === n && !customCount ? "default" : "outline"}
                onClick={() => {
                  setQuestionCount(n);
                  setCustomCount("");
                }}
              >
                {n}
              </Button>
            ))}
          </div>
          <div>
            <Label htmlFor="custom-count">Custom count (1–300)</Label>
            <Input
              id="custom-count"
              type="number"
              min={1}
              max={300}
              placeholder="e.g. 25"
              value={customCount}
              onChange={(e) => setCustomCount(e.target.value)}
              className="mt-2 max-w-[140px]"
            />
          </div>
          <Badge variant="secondary">{effectiveCount} OMR slots will be created</Badge>
        </CardContent>
      </Card>

      <Card className="glass mt-4">
        <CardContent className="pt-6 space-y-4">
          <div>
            <Label htmlFor="title">Test title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="NEET Mock Paper 1"
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              min={5}
              max={300}
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value, 10) || 180)}
              className="mt-2"
            />
          </div>
        </CardContent>
      </Card>

      <Button
        variant="gradient"
        size="lg"
        className={cn("w-full mt-6 gap-2")}
        disabled={!file || saving || effectiveCount < 1}
        onClick={handleStart}
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileText className="h-4 w-4" />
        )}
        Open PDF & start OMR
      </Button>
    </div>
  );
}

export default function UploadPage() {
  return (
    <ProtectedRoute>
      <UploadContent />
    </ProtectedRoute>
  );
}
