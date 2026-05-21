"use client";

import { useState, useEffect, useCallback } from "react";
import { Key, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  parseAnswerKeyInput,
  isCompleteAnswerKey,
} from "@/lib/answer-key-parser";
import { extractTextFromFile } from "@/lib/document-parser";

const LETTERS = ["A", "B", "C", "D"];

interface AnswerKeyDialogProps {
  open: boolean;
  questionCount: number;
  onConfirm: (answerKey: number[]) => void | Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

export function AnswerKeyDialog({
  open,
  questionCount,
  onConfirm,
  onCancel,
  loading = false,
}: AnswerKeyDialogProps) {
  const [pasteText, setPasteText] = useState("");
  const [manual, setManual] = useState<(number | null)[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setManual(Array(questionCount).fill(null));
      setPasteText("");
      setError(null);
    }
  }, [questionCount, open]);

  const filledManual = manual.filter((v) => v !== null).length;

  const tryPaste = useCallback((): number[] | null => {
    return parseAnswerKeyInput(pasteText, questionCount);
  }, [pasteText, questionCount]);

  const applyPasteToManual = () => {
    const parsed = tryPaste();
    if (!parsed) {
      setError(
        `Could not parse. Use ${questionCount} letters (ABCD…) or lines like "1. A".`
      );
      return;
    }
    setManual(parsed);
    setError(null);
  };

  const buildFromManual = (): number[] | null => {
    if (manual.some((v) => v === null)) return null;
    return manual as number[];
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError(null);
    try {
      const { text } = await extractTextFromFile(f);
      const parsed = parseAnswerKeyInput(text, questionCount);
      if (parsed) {
        setManual(parsed);
        setPasteText(text.slice(0, 1500));
      } else {
        setError("Could not read enough answers from file.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "File parse failed");
    }
  };

  const handleConfirm = async () => {
    let key = buildFromManual();
    if (!key) key = tryPaste();
    if (!key || !isCompleteAnswerKey(key, questionCount)) {
      setError(`Enter all ${questionCount} answers (A–D) before scoring.`);
      return;
    }
    setError(null);
    await onConfirm(key);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && !loading && onCancel()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-primary" />
            Answer key required
          </DialogTitle>
          <DialogDescription>
            OMR responses saved. Add the official key for all{" "}
            <strong>{questionCount}</strong> questions to score accurately.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div>
            <Label className="text-xs uppercase text-muted-foreground">
              Quick grid — tap A/B/C/D per question
            </Label>
            <p className="text-xs text-muted-foreground mb-2">
              {filledManual}/{questionCount} set
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {manual.map((val, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-lg border border-border/60 p-2 bg-muted/20"
                >
                  <span className="text-xs font-bold w-6">Q{i + 1}</span>
                  <div className="flex gap-0.5 flex-1">
                    {LETTERS.map((letter, idx) => (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => {
                          const next = [...manual];
                          next[i] = idx;
                          setManual(next);
                        }}
                        className={`flex-1 text-xs py-1 rounded border transition-colors ${
                          val === idx
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border/50 hover:bg-muted/60"
                        }`}
                      >
                        {letter}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="paste-key">Or paste answer key</Label>
            <textarea
              id="paste-key"
              className="mt-2 w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
              placeholder={`1. A\n2. B\n… or ABCD (${questionCount} letters)`}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={applyPasteToManual}
            >
              Apply paste
            </Button>
          </div>

          <div>
            <Label>Or upload key file (PDF / DOCX / TXT)</Label>
            <Input
              type="file"
              accept=".pdf,.docx,.txt"
              className="mt-2"
              onChange={handleFile}
            />
          </div>
        </div>

        {error && <p className="text-sm text-destructive mt-2">{error}</p>}

        <div className="flex items-center justify-between mt-4 pt-2 border-t">
          <Badge variant="secondary">
            {filledManual}/{questionCount} keyed
          </Badge>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel} disabled={loading}>
              Back
            </Button>
            <Button variant="gradient" onClick={handleConfirm} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" /> Scoring…
                </>
              ) : (
                "Score & finish"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
