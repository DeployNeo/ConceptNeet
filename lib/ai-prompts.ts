import type { Difficulty, Subject } from "@/types";
import { normalizeScientificContent } from "@/lib/scientific-text";

export function buildNEETQuestionPrompt(
  subject: Subject,
  count: number,
  difficulty: Difficulty,
  topic?: string
): string {
  const subjectGuide: Record<Subject, string> = {
    Physics: `Topics: Mechanics, Rotational Motion, Thermodynamics, SHM, Waves, Optics, Modern Physics, Electrostatics, Magnetism, Current Electricity.
Include numerical problems with units. Include assertion-reason style where appropriate.`,
    Chemistry: `Topics: Physical Chemistry numericals, Organic mechanisms & named reactions, Inorganic periodic trends & exceptions.
For Organic: show electron movement, intermediates. For Physical: step-by-step numericals with formulas.`,
    Biology: `NCERT line-based questions, diagram concepts, tables, exceptions, mnemonics.
High-weightage: Human Physiology, Genetics, Ecology, Plant Physiology, Cell Biology.`,
  };

  const topicLine = topic?.trim()
    ? `Focus chapter/topic: "${topic.trim()}" — every question must target this.`
    : "Spread across high-weightage NEET chapters.";

  return `You are a senior NEET UG examiner (NTA pattern, NCERT-focused) creating ${count} questions for ${subject}.
Difficulty: ${difficulty}.
${topicLine}

${subjectGuide[subject]}

STRICT REQUIREMENTS:
- REAL NEET exam level — not school-level
- Exactly 4 options with ONE correct answer (tricky conceptual distractors)
- Mix: conceptual, numerical, assertion-reason (where valid)
- No duplicate or vague questions
- No wrong answers — verify each correctAnswer index
- NCERT-aligned syllabus

FORMATTING (CRITICAL — equations & chemistry MUST render correctly):
- NEVER use HTML tags (<sup>, <sub>, <b>, <i>, <br>) — they will NOT display
- Use LaTeX inside $...$ for inline math/chemistry, $$...$$ for display equations
- Chemistry examples:
  - $H_2SO_4$, $CH_3COOH$, $NH_4^+$, $Ca^{2+}$
  - $2H_2(g) + O_2(g) \\rightarrow 2H_2O(l)$
  - $CH_4 + 2O_2 \\rightarrow CO_2 + 2H_2O$
  - $\\ce{2H2 + O2 -> 2H2O}$ (mhchem style allowed)
- Physics examples: $F = ma$, $v^2 = u^2 + 2as$, $\\frac{1}{2}mv^2$, $E = h\\nu$
- Biology: use plain text or $\\text{DNA}$ for symbols; genetics $F_1$, $F_2$
- Write FULL balanced equations and complete formulas — never truncate or use placeholders
- Apply same LaTeX rules to options and explanation steps

Each question JSON object MUST include:
{
  "text": "question stem with $LaTeX$",
  "options": ["$A$ option","$B$ option","$C$ option","$D$ option"],
  "correctAnswer": 0,
  "explanation": {
    "steps": ["step 1", "step 2"],
    "concept": "core concept",
    "formula": "key formula if applicable",
    "shortcut": "fast solving trick",
    "commonMistake": "what students get wrong",
    "ncertRef": "NCERT chapter/topic reference",
    "solvingTimeSeconds": 90
  },
  "difficulty": "${difficulty}",
  "topic": "specific chapter topic",
  "questionType": "conceptual|numerical|assertion-reason"
}

Return ONLY valid JSON: { "questions": [ ...exactly ${count} objects... ] }
No markdown. No preamble.
correctAnswer: 0-indexed (0=A, 1=B, 2=C, 3=D).`;
}

export function flattenExplanation(explanation: unknown): string {
  const norm = (s: string) => normalizeScientificContent(s);
  if (typeof explanation === "string") return norm(explanation);
  if (explanation && typeof explanation === "object") {
    const e = explanation as Record<string, unknown>;
    const parts: string[] = [];
    if (Array.isArray(e.steps)) {
      parts.push(
        "Steps:\n" + e.steps.map((s) => norm(String(s))).join("\n")
      );
    }
    if (e.concept) parts.push(`Concept: ${norm(String(e.concept))}`);
    if (e.formula) parts.push(`Formula: ${norm(String(e.formula))}`);
    if (e.shortcut) parts.push(`Shortcut: ${norm(String(e.shortcut))}`);
    if (e.commonMistake) parts.push(`Common mistake: ${norm(String(e.commonMistake))}`);
    if (e.ncertRef) parts.push(`NCERT: ${String(e.ncertRef)}`);
    return parts.join("\n\n") || "Refer NCERT for detailed solution.";
  }
  return "Refer NCERT for detailed solution.";
}
