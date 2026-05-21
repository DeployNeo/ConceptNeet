"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { completeGoogleRedirectSignIn } from "@/services/auth";
import { isFirebaseConfigured } from "@/firebase/config";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/hooks/use-toast";

export function GoogleAuthHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const handledRef = useRef(false);

  useEffect(() => {
    if (!isFirebaseConfigured() || handledRef.current) return;
    handledRef.current = true;

    completeGoogleRedirectSignIn()
      .then((user) => {
        if (!user) return;
        useAuthStore.getState().setUser(user);
        if (pathname === "/login" || pathname === "/signup") {
          router.replace("/dashboard");
        }
      })
      .catch((err) => {
        const code = (err as { code?: string })?.code;
        if (code === "auth/no-auth-event") return;
        toast({
          title: "Google sign-in failed",
          description:
            err instanceof Error
              ? err.message
              : "Add your site to Firebase Authorized domains and retry.",
          variant: "destructive",
        });
      });
  }, [router, pathname, toast]);

  return null;
}
