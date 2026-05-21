export function parseAnswerKeyText(text: string): Record<number, number> {
  const normalized = text.replace(/\r\n/g, "\n");
  const map: Record<number, number> = {};

  const patterns = [
    /(?:^|\n)\s*(\d{1,3})\s*[\.\)\:\-]\s*[\(\[]?([A-Da-d])[\)\]]?/g,
    /(?:^|\n)\s*Q\s*(\d{1,3})\s*[\:\-]\s*([A-Da-d])/gi,
  ];

  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(normalized)) !== null) {
      const num = parseInt(match[1], 10);
      const letter = match[2].toUpperCase();
      const idx = letter.charCodeAt(0) - 65;
      if (num > 0 && idx >= 0 && idx <= 3) {
        map[num] = idx;
      }
    }
  }

  return map;
}

export function applyAnswerKey(
  questions: { number: number; correctAnswer?: number }[],
  keyMap: Record<number, number>
): void {
  for (const q of questions) {
    if (keyMap[q.number] !== undefined) {
      q.correctAnswer = keyMap[q.number];
    }
  }
}

export function letterToIndex(letter: string): number | null {
  const idx = letter.trim().toUpperCase().charCodeAt(0) - 65;
  return idx >= 0 && idx <= 3 ? idx : null;
}

/** Build 0-based answer array for questions 1..count from a number→letter map. */
export function answerKeyMapToArray(
  count: number,
  keyMap: Record<number, number>
): (number | null)[] {
  const arr: (number | null)[] = [];
  for (let i = 1; i <= count; i++) {
    arr.push(keyMap[i] !== undefined ? keyMap[i] : null);
  }
  return arr;
}

/** Parse compact keys like "ABCDAB" or line-based "1.A 2.B". */
export function parseAnswerKeyInput(text: string, questionCount: number): number[] | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const map = parseAnswerKeyText(trimmed);
  if (Object.keys(map).length >= Math.min(3, questionCount)) {
    const arr = answerKeyMapToArray(questionCount, map);
    if (arr.every((v) => v !== null)) return arr as number[];
    if (arr.filter((v) => v !== null).length >= questionCount * 0.5) {
      return fillMissingAnswers(arr, questionCount);
    }
  }

  const compact = trimmed.replace(/[^A-Da-d]/g, "").toUpperCase();
  if (compact.length >= questionCount) {
    const out: number[] = [];
    for (let i = 0; i < questionCount; i++) {
      const idx = letterToIndex(compact[i]);
      if (idx === null) return null;
      out.push(idx);
    }
    return out;
  }

  return null;
}

function fillMissingAnswers(arr: (number | null)[], count: number): number[] | null {
  const last = [...arr].reverse().find((v) => v !== null) ?? 0;
  const filled = arr.map((v) => (v !== null ? v : last));
  if (filled.length !== count || filled.some((v) => v === null)) return null;
  return filled as number[];
}

export function isCompleteAnswerKey(key: number[], count: number): boolean {
  return key.length === count && key.every((v) => v >= 0 && v <= 3);
}
