"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

/** Sends logged-in users straight to the dashboard (login/signup pages). */
export function RedirectIfAuthenticated() {
  const { user, initialized, loading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (initialized && !loading && user) {
      router.replace("/dashboard");
    }
  }, [user, initialized, loading, router]);

  return null;
}
