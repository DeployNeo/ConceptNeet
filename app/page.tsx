import Link from "next/link";
import {
  Brain,
  BarChart3,
  Sparkles,
  ArrowRight,
  CheckCircle,
  FileText,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Sparkles,
    title: "AI Question Generator",
    description: "OpenRouter-powered exam MCQs with explanations, difficulty, and topic tags.",
  },
  {
    icon: FileText,
    title: "PDF / DOC OMR Mode",
    description: "Upload question papers, auto-extract MCQs, and take tests with split PDF + OMR UI.",
  },
  {
    icon: Brain,
    title: "CBT Exam Interface",
    description: "JEE/NEET-style palette, timer, negative marking, and keyboard shortcuts.",
  },
  {
    icon: BarChart3,
    title: "Smart Analytics",
    description: "Scores, weak topics, streaks, and Recharts performance graphs.",
  },
];

export default function HomePage() {
  return (
    <div>
      <section className="container mx-auto px-4 py-20 md:py-32 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm text-primary mb-6">
          <Sparkles className="h-4 w-4" />
          ExamFlow AI
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-4xl mx-auto">
          Smart Exams.{" "}
          <span className="text-gradient">Smarter Analysis.</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
          Generate AI tests or upload PDF/DOC question papers — take CBT & OMR exams with
          real-time sync, analytics, and premium exam software UX.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <Button variant="gradient" size="lg" asChild>
            <Link href="/signup">
              Start Free <ArrowRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
        <div className="mt-12 flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
          {["AI Tests", "PDF OMR", "Auto-save", "Dark Mode", "Analytics"].map((item) => (
            <span key={item} className="flex items-center gap-1">
              <CheckCircle className="h-4 w-4 text-emerald-500" /> {item}
            </span>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <Card className="glass border-primary/20 hover:shadow-xl transition-shadow">
            <CardContent className="p-8 text-center">
              <Sparkles className="h-10 w-10 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-bold">Mode 1 — AI Generator</h3>
              <p className="text-sm text-muted-foreground mt-2 mb-6">
                Subject, chapter, difficulty, count — strict JSON MCQs via OpenRouter.
              </p>
              <Button variant="gradient" asChild>
                <Link href="/generate">Generate Test</Link>
              </Button>
            </CardContent>
          </Card>
          <Card className="glass border-blue-500/20 hover:shadow-xl transition-shadow">
            <CardContent className="p-8 text-center">
              <Upload className="h-10 w-10 text-blue-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold">Mode 2 — PDF OMR</h3>
              <p className="text-sm text-muted-foreground mt-2 mb-6">
                Upload PDF/DOCX, extract questions, PDF viewer + OMR panel.
              </p>
              <Button variant="outline" asChild>
                <Link href="/upload">Upload Paper</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">
          Built for serious exam prep
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <Card key={f.title} className="glass hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 mb-4">
                  <f.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">{f.title}</h3>
                <p className="text-sm text-muted-foreground mt-2">{f.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-4 py-20 text-center">
        <Card className="glass max-w-3xl mx-auto overflow-hidden">
          <div className="h-1.5 w-full bg-hero-gradient" />
          <CardContent className="p-12">
            <h2 className="text-2xl md:text-3xl font-bold">Ready to flow?</h2>
            <p className="text-muted-foreground mt-3 mb-8">
              Join ExamFlow AI — AI tests, uploaded papers, and deep analytics in one platform.
            </p>
            <Button variant="gradient" size="lg" asChild>
              <Link href="/signup">Create Free Account</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
