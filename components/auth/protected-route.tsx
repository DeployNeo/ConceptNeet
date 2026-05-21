"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { isFirebaseConfigured } from "@/firebase/config";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, initialized } = useAuthStore();
  const router = useRouter();
  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    if (!initialized || loading) return;
    if (!firebaseReady) return;
    if (!user) {
      router.replace("/login");
    }
  }, [user, loading, initialized, router, firebaseReady]);

  if (!initialized || loading) {
    return (
      <div className="container mx-auto p-6 space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!firebaseReady) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-lg">
        <Card className="glass">
          <CardHeader>
            <CardTitle>Firebase not configured</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              Add your Firebase credentials to <code className="text-primary">.env.local</code>{" "}
              (see <code>.env.example</code>), then restart the dev server.
            </p>
            <Button variant="gradient" asChild>
              <Link href="/">Back to Home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
