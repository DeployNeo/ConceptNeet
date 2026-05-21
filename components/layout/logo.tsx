import Link from "next/link";
import { GraduationCap } from "lucide-react";

export function Logo({ size = "default" }: { size?: "sm" | "default" }) {
  const textSize = size === "sm" ? "text-lg" : "text-2xl";
  return (
    <Link href="/" className="flex items-center gap-2 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hero-gradient shadow-lg group-hover:scale-105 transition-transform">
        <GraduationCap className="h-5 w-5 text-white" />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`font-bold ${textSize} bg-hero-gradient bg-clip-text text-transparent`}>
          ExamFlow AI
        </span>
        {size !== "sm" && (
          <span className="text-[10px] text-muted-foreground hidden sm:block">
            Smart Exams. Smarter Analysis.
          </span>
        )}
      </div>
    </Link>
  );
}
