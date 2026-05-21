"use client";

import { useAuth } from "@/hooks/useAuth";
import { GoogleAuthHandler } from "@/components/auth/google-auth-handler";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useAuth();
  return (
    <>
      <GoogleAuthHandler />
      {children}
    </>
  );
}
