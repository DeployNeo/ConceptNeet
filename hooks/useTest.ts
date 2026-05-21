"use client";

import { useEffect, useCallback, useRef } from "react";
import { useTestStore } from "@/store/testStore";
import { saveTestProgress } from "@/services/firestore";
import { saveUploadedTestProgress } from "@/services/uploaded-tests";
import { isFirebaseConfigured } from "@/firebase/config";
import { isCloudDocumentId } from "@/lib/firestore-id";
import { debounce } from "@/lib/debounce";

export function useTestTimer() {
  const { timeRemainingSeconds, isSubmitted, tickTimer } = useTestStore();

  useEffect(() => {
    if (isSubmitted || timeRemainingSeconds <= 0) return;
    const interval = setInterval(tickTimer, 1000);
    return () => clearInterval(interval);
  }, [isSubmitted, timeRemainingSeconds, tickTimer]);

  return { timeRemainingSeconds, isTimeUp: timeRemainingSeconds <= 0 && !isSubmitted };
}

export function useTestAutoSave() {
  const { testId, answers, currentIndex, isSubmitted, timeRemainingSeconds, examMode } =
    useTestStore();

  const save = useCallback(async () => {
    if (!testId || isSubmitted) return;

    try {
      if (examMode === "omr") {
        await saveUploadedTestProgress(
          testId,
          answers,
          currentIndex,
          timeRemainingSeconds
        );
        return;
      }
      if (!isFirebaseConfigured() || !isCloudDocumentId(testId)) return;
      await saveTestProgress(testId, answers, currentIndex, timeRemainingSeconds);
    } catch {
      // Zustand persist is the offline fallback
    }
  }, [testId, answers, currentIndex, isSubmitted, timeRemainingSeconds, examMode]);

  const debouncedSaveRef = useRef(debounce(save, 4000));

  useEffect(() => {
    debouncedSaveRef.current = debounce(save, 4000);
  }, [save]);

  useEffect(() => {
    if (!testId || isSubmitted) return;
    const interval = setInterval(save, 20000);
    return () => clearInterval(interval);
  }, [testId, isSubmitted, save]);

  useEffect(() => {
    if (!testId || isSubmitted) return;
    debouncedSaveRef.current();
  }, [answers, currentIndex, testId, isSubmitted]);
}
