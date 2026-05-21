"use client";

import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/firebase/config";
import { ensureUserProfile, getUserProfile } from "@/services/auth";
import { useAuthStore } from "@/store/authStore";

export function useAuth() {
  const { user, profile, loading, initialized, setUser, setProfile, setLoading, setInitialized, reset } =
    useAuthStore();

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setLoading(false);
      setInitialized(true);
      return;
    }

    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        await ensureUserProfile(firebaseUser);
        const userProfile = await getUserProfile(firebaseUser.uid);
        setProfile(userProfile);
      } else {
        reset();
      }
      setLoading(false);
      setInitialized(true);
    });

    return () => unsubscribe();
  }, [setUser, setProfile, setLoading, setInitialized, reset]);

  return { user, profile, loading, initialized, isAuthenticated: !!user };
}
