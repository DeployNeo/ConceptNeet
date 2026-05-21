import type { ParsedOMRQuestion } from "@/types";

const QUESTION_SPLIT =
  /(?=(?:^|\n)\s*(?:Q(?:uestion)?\s*)?(\d{1,3})[\.\):\-]\s)/gim;

const OPTION_PATTERNS = [
  /(?:^|\n)\s*[\(\[]?([A-D])[\)\]\.\:\-]\s+([^\n]+)/gim,
  /(?:^|\n)\s*\(([a-d])\)\s+([^\n]+)/gim,
];

function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ \u00a0]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractOptions(block: string): string[] {
  const options: string[] = [];

  for (const pattern of OPTION_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    const found: { letter: string; text: string }[] = [];

    while ((match = pattern.exec(block)) !== null) {
      const letter = match[1].toUpperCase();
      const idx = letter.charCodeAt(0) - 65;
      if (idx >= 0 && idx < 4) {
        found[idx] = { letter, text: match[2].trim() };
      }
    }

    if (found.filter(Boolean).length >= 2) {
      for (let i = 0; i < 4; i++) {
        options.push(found[i]?.text ?? `Option ${String.fromCharCode(65 + i)}`);
      }
      return options;
    }
  }

  return ["Option A", "Option B", "Option C", "Option D"];
}

function stripOptionsFromStem(block: string): string {
  let stem = block;
  for (const pattern of OPTION_PATTERNS) {
    stem = stem.replace(pattern, "");
  }
  return stem.replace(/\s+/g, " ").trim().slice(0, 500);
}

export function parseQuestionsFromText(rawText: string): ParsedOMRQuestion[] {
  const text = normalizeText(rawText);
  if (!text) return [];

  const blocks = text.split(QUESTION_SPLIT).filter((b) => b.trim().length > 10);

  if (blocks.length <= 1) {
    const numbered = text.split(/(?=(?:^|\n)\s*\d{1,3}[\.\)]\s)/gim).filter(Boolean);
    if (numbered.length > 1) {
      return parseBlocks(numbered);
    }
    return fallbackSplit(text);
  }

  return parseBlocks(blocks);
}

function parseBlocks(blocks: string[]): ParsedOMRQuestion[] {
  const questions: ParsedOMRQuestion[] = [];

  for (const block of blocks) {
    const numMatch = block.match(/^\s*(?:Q(?:uestion)?\s*)?(\d{1,3})[\.\):\-]?\s*/i);
    const number = numMatch ? parseInt(numMatch[1], 10) : questions.length + 1;
    const body = numMatch ? block.slice(numMatch[0].length) : block;
    const options = extractOptions(body);
    const stem = stripOptionsFromStem(body) || `Question ${number}`;

    if (stem.length < 3 && options.every((o) => o.startsWith("Option "))) continue;

    questions.push({
      id: `q-${number}`,
      number,
      text: stem,
      options,
    });
  }

  return dedupeQuestions(questions);
}

function fallbackSplit(text: string): ParsedOMRQuestion[] {
  const lines = text.split("\n").filter((l) => l.trim().length > 8);
  const chunkSize = Math.max(4, Math.floor(lines.length / Math.min(20, Math.ceil(lines.length / 5))));
  const chunks: string[] = [];

  for (let i = 0; i < lines.length; i += chunkSize) {
    chunks.push(lines.slice(i, i + chunkSize).join(" "));
  }

  return chunks.map((chunk, i) => ({
    id: `q-${i + 1}`,
    number: i + 1,
    text: chunk.slice(0, 300),
    options: ["Option A", "Option B", "Option C", "Option D"],
  }));
}

function dedupeQuestions(questions: ParsedOMRQuestion[]): ParsedOMRQuestion[] {
  const seen = new Set<number>();
  return questions.filter((q) => {
    if (seen.has(q.number)) return false;
    seen.add(q.number);
    return true;
  });
}

export function parsedToExamQuestions(
  parsed: ParsedOMRQuestion[],
  source: "pdf" | "docx" = "pdf"
): import("@/types").Question[] {
  return parsed.map((p) => ({
    id: p.id,
    subject: "Physics" as const,
    text: p.text,
    options: p.options.length >= 4 ? p.options.slice(0, 4) : ["A", "B", "C", "D"],
    correctAnswer: p.correctAnswer ?? 0,
    explanation: "",
    difficulty: "medium" as const,
    source,
    questionNumber: p.number,
    topic: "Uploaded paper",
  }));
}
