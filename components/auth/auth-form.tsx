"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { signIn, signUp, signInWithGoogle, resetPassword, shouldUseGoogleRedirect } from "@/services/auth";
import { isFirebaseConfigured } from "@/firebase/config";
import { useToast } from "@/hooks/use-toast";

type AuthMode = "login" | "signup" | "forgot";

interface AuthFormProps {
  mode: AuthMode;
}

export function AuthForm({ mode }: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const titles: Record<AuthMode, { title: string; desc: string }> = {
    login: { title: "Welcome back", desc: "Sign in to continue your NEET prep" },
    signup: { title: "Create account", desc: "Start your AI-powered NEET journey" },
    forgot: { title: "Reset password", desc: "We'll send a reset link to your email" },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured()) {
      toast({
        title: "Firebase not configured",
        description: "Add Firebase credentials to .env.local",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        await signIn(email, password);
        router.replace("/dashboard");
      } else if (mode === "signup") {
        await signUp(email, password, name);
        router.replace("/dashboard");
      } else {
        await resetPassword(email);
        toast({ title: "Email sent", description: "Check your inbox for reset link" });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Authentication failed",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (!isFirebaseConfigured()) {
      toast({
        title: "Firebase not configured",
        description: "Add Firebase credentials to .env.local",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      await signInWithGoogle();
      if (!shouldUseGoogleRedirect()) {
        router.replace("/dashboard");
      } else {
        toast({
          title: "Redirecting to Google",
          description: "Complete sign-in, then you will return to your dashboard.",
        });
      }
    } catch (err) {
      if (err instanceof Error && err.message === "REDIRECT_IN_PROGRESS") {
        toast({
          title: "Redirecting to Google",
          description: "Complete sign-in in the new page.",
        });
        return;
      }
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Google sign-in failed",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-md"
    >
      <Card className="border-border/50 shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle>{titles[mode].title}</CardTitle>
          <CardDescription>{titles[mode].desc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "login" && (
                    <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                      Forgot password?
                    </Link>
                  )}
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
            )}
            <Button type="submit" variant="gradient" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" && "Sign In"}
              {mode === "signup" && "Create Account"}
              {mode === "forgot" && "Send Reset Link"}
            </Button>
          </form>

          {mode !== "forgot" && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border/50" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                On production, add <code className="text-primary">neet-ace.vercel.app</code> to
                Firebase → Authentication → Authorized domains.
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleGoogle}
                disabled={loading}
              >
                <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Google
              </Button>
            </>
          )}

          <p className="text-center text-sm text-muted-foreground">
            {mode === "login" && (
              <>
                No account?{" "}
                <Link href="/signup" className="text-primary hover:underline">
                  Sign up
                </Link>
              </>
            )}
            {mode === "signup" && (
              <>
                Have an account?{" "}
                <Link href="/login" className="text-primary hover:underline">
                  Sign in
                </Link>
              </>
            )}
            {mode === "forgot" && (
              <Link href="/login" className="text-primary hover:underline">
                Back to login
              </Link>
            )}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
