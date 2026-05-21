"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ExamInterface } from "@/components/test/exam-interface";
import { useTestStore } from "@/store/testStore";

function ExamContent() {
  const router = useRouter();
  const { questions, isSubmitted } = useTestStore();

  useEffect(() => {
    if (questions.length === 0 && !isSubmitted) {
      router.replace("/dashboard");
    }
  }, [questions, isSubmitted, router]);

  return <ExamInterface />;
}

export default function ExamPage() {
  return (
    <ProtectedRoute>
      <ExamContent />
    </ProtectedRoute>
  );
}
