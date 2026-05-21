/** Attempt to parse JSON from AI output with light repair. */
export function parseJsonArray<T>(raw: string): T[] {
  const cleaned = raw
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  const attempts = [
    cleaned,
    extractBracketBlock(cleaned, "[", "]"),
    extractBracketBlock(cleaned, "{", "}"),
  ].filter(Boolean) as string[];

  for (const attempt of attempts) {
    try {
      const fixed = repairJson(attempt);
      const parsed = JSON.parse(fixed) as unknown;
      const arr = unwrapToArray(parsed);
      if (Array.isArray(arr) && arr.length > 0) return arr as T[];
    } catch {
      continue;
    }
  }

  throw new Error("Could not parse AI response as JSON");
}

function extractBracketBlock(text: string, open: string, close: string): string | null {
  const start = text.indexOf(open);
  const end = text.lastIndexOf(close);
  if (start === -1 || end === -1 || end <= start) return null;
  return text.slice(start, end + 1);
}

function repairJson(text: string): string {
  return text
    .replace(/,\s*]/g, "]")
    .replace(/,\s*}/g, "}")
    .replace(/\u201c|\u201d/g, '"')
    .replace(/\u2018|\u2019/g, "'");
}

function unwrapToArray(parsed: unknown): unknown[] {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    for (const key of ["questions", "data", "items", "results"]) {
      if (Array.isArray(obj[key])) return obj[key] as unknown[];
    }
    const first = Object.values(obj).find((v) => Array.isArray(v));
    if (Array.isArray(first)) return first;
  }
  return [];
}
