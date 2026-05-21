"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TestCardProps {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  gradient: string;
  delay?: number;
}

export function TestCard({
  title,
  description,
  href,
  icon: Icon,
  badge,
  gradient,
  delay = 0,
}: TestCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.4 }}
      whileHover={{ scale: 1.02 }}
    >
      <Link href={href}>
        <Card className="h-full cursor-pointer hover:shadow-xl hover:border-primary/40 transition-all duration-300 overflow-hidden group">
          <div className={cn("h-1.5 w-full bg-gradient-to-r", gradient)} />
          <CardHeader>
            <div className="flex items-start justify-between">
              <div
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br",
                  gradient.replace("to-", "to-").split(" ")[0] + "/30",
                  "to-transparent"
                )}
              >
                <Icon className="h-6 w-6 text-primary" />
              </div>
              {badge && <Badge variant="secondary">{badge}</Badge>}
            </div>
            <CardTitle className="text-lg mt-2">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <span className="inline-flex items-center text-sm text-primary font-medium group-hover:gap-2 transition-all">
              Start Test <ArrowRight className="h-4 w-4 ml-1" />
            </span>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
