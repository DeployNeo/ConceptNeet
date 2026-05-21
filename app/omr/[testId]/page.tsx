"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { OmrExamInterface } from "@/components/omr/omr-exam-interface";
import { useAuthStore } from "@/store/authStore";
import { useTestStore } from "@/store/testStore";
import { getUploadedTest } from "@/services/uploaded-tests";
import { startOmrSession } from "@/lib/start-omr";

function OmrPageContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const testId = params.testId as string;
  const { testId: activeId, pdfUrl } = useTestStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !testId) return;

    async function load() {
      if (activeId === testId && pdfUrl) {
        setLoading(false);
        return;
      }

      const uploaded = await getUploadedTest(testId);
      if (!uploaded) {
        router.replace("/upload");
        return;
      }

      const url = uploaded.fileUrl || "";
      if (!url && typeof window !== "undefined") {
        router.replace("/upload");
        return;
      }

      startOmrSession(uploaded, url);
      setLoading(false);
    }

    load();
  }, [user, testId, activeId, pdfUrl, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh] gap-2 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" /> Loading OMR session…
      </div>
    );
  }

  return <OmrExamInterface />;
}

export default function OmrExamPage() {
  return (
    <ProtectedRoute>
      <OmrPageContent />
    </ProtectedRoute>
  );
}
