# MASTER CURSOR PROMPT — NEETAce (Optimized Productive Version)

Build a FULLY WORKING modern NEET mock test web app called **NEETAce** using:

- Next.js 15 + TypeScript
- Tailwind CSS + shadcn/ui
- Firebase Auth + Firestore
- OpenRouter AI API
- Zustand, Recharts, Framer Motion

**Standards:** production-ready, mobile responsive, premium UI, dark mode, no dummy code, no TS errors, reusable components, proper folder structure, loading/error states.

**Core features:** Auth (email, Google, forgot password, protected routes), dashboard (stats, weak subjects, charts, streak), CBT tests (full/subject/revision, timer, palette, mark for review, auto-save, NEET +4/-1/0), AI question generation, results + analytics, Firestore collections (`users`, `questions`, `tests`, `results`, `analytics`).

See `README.md` for setup. Agent rules: `.cursor/rules/neetace-advanced.mdc`.

---

# ADVANCED NEET QUESTION QUALITY & LEARNING SYSTEM

The AI question generation system must be EXTREMELY HIGH QUALITY and NEET accurate.

## Question Quality Requirements

Generate questions at REAL NEET exam level.

Questions must:

- Follow actual NEET pattern
- Be NCERT-focused
- Have tricky conceptual options
- Avoid repetitive wording
- Include numerical problems
- Include assertion-reason questions
- Include conceptual traps
- Match real NEET difficulty progression

AI must NEVER generate: vague questions, duplicate questions, wrong answers, low-quality distractors, incomplete explanations.

## Real-Time Results & Live Dashboard

### Accurate Result Engine

- +4 correct, -1 wrong, 0 skipped
- Exact score, subject-wise score, percentage, accuracy, time efficiency, rank estimation, performance percentile
- Validated, server-safe, synced with Firestore — no duplicate calculations, no frontend-only math

### Live Dashboard Updates

Firebase realtime listeners; auto-refresh accuracy, total tests, graphs, recent scores, weak subjects, study time, rank, streak — no manual refresh.

### Advanced Analytics Engine

Subject/chapter performance, time per question, weak topic heatmaps, improvement trends, daily consistency, speed vs accuracy, AI mistake patterns. Use Recharts with smooth real-time updates.

### Performance Tracking

Questions attempted, correct/wrong/skipped, average solving time, strongest/weakest subject, test history, chapter mastery — all in Firestore.

### Auto Save & Sync

Real-time auto-save, crash recovery, resume unfinished tests, cross-device sync, offline progress caching.

### Result Validation

Validate answers and scores before save; prevent duplicate submissions and corrupted analytics.

## Explanation System

Every question: step-by-step explanation, formula derivation, concept, shortcuts, common mistakes, NCERT reference, difficulty, estimated solving time.

**Physics:** full derivation, formula breakdown, units, graphs, intuition, shortcut and alternative methods (Mechanics through Current Electricity).

**Chemistry:** mechanisms, organic pathways, named reactions, periodic trends, memory tricks, NCERT theory, exceptions.

**Biology:** NCERT line-based Qs, diagrams, mnemonics, exceptions, tables, flowcharts, high-weightage topics.

## Smart AI Features

Adaptive difficulty, weak topic detection, personalized generation, revision tests, study recommendations, mistake analysis, revision notes, formula sheets, chapter summaries.

## Advanced Test Features

Full syllabus mocks, previous year pattern, time-pressure mode, AI custom tests, daily challenges, rapid-fire revision, chapter mastery, rank prediction, performance heatmaps.

## Premium Learning Features

Formula notebook, bookmarks, flashcards, NCERT lines, revision planner, daily goals, Pomodoro timer, streaks, achievement badges.

## AI Prompt Engineering

OpenRouter prompts: think like NEET examiner, realistic MCQs, balanced difficulty, answer accuracy, strict JSON, explanations always. Response validation, JSON repair, retries, duplicate detection, hallucination prevention, quality scoring.

## Final Goal

Feel like Allen + Aakash + PhysicsWallah + Unacademy + NEETprep with modern AI — a PREMIUM AI NEET preparation platform for serious aspirants.
