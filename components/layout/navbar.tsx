"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, LayoutDashboard, Sparkles, Upload } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/authStore";
import { logOut } from "@/services/auth";
import { isFirebaseConfigured } from "@/firebase/config";
import { useToast } from "@/hooks/use-toast";

export function Navbar() {
  const { user } = useAuthStore();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      if (isFirebaseConfigured()) await logOut();
      useAuthStore.getState().reset();
      router.push("/login");
    } catch {
      toast({ title: "Error", description: "Failed to sign out", variant: "destructive" });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/60 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Logo size="sm" />
        <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
          {user && (
            <>
              <Link href="/dashboard" className="hover:text-foreground transition-colors flex items-center gap-1">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <Link href="/generate" className="hover:text-foreground transition-colors flex items-center gap-1">
                <Sparkles className="h-4 w-4" /> AI Generator
              </Link>
              <Link href="/upload" className="hover:text-foreground transition-colors flex items-center gap-1">
                <Upload className="h-4 w-4" /> PDF OMR
              </Link>
              <Link href="/bookmarks" className="hover:text-foreground transition-colors">
                Bookmarks
              </Link>
            </>
          )}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Login</Link>
              </Button>
              <Button variant="gradient" size="sm" asChild>
                <Link href="/signup">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
