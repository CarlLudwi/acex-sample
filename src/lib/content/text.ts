/** Small text measurements used by the checker. Plain heuristics, good enough for warnings. */

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

export function words(text: string): string[] {
  return text.match(WORD) ?? [];
}

export function countWords(text: string): number {
  return words(text).length;
}

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[\p{Lu}"“(\d])/u)
    .map((s) => s.trim())
    .filter((s) => words(s).length > 0);
}

/** Rough English syllable count. */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length === 0) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** Flesch–Kincaid grade level. */
export function fleschKincaidGrade(text: string): number {
  const ws = words(text);
  const ss = Math.max(1, sentences(text).length);
  if (ws.length === 0) return 0;
  const syl = ws.reduce((sum, w) => sum + syllables(w), 0);
  return 0.39 * (ws.length / ss) + 11.8 * (syl / ws.length) - 15.59;
}

export function normalize(text: string): string {
  return words(text).join(" ").toLowerCase();
}

function shingles(text: string, size = 3): Set<string> {
  const ws = normalize(text).split(" ");
  const out = new Set<string>();
  for (let i = 0; i + size <= ws.length; i++) out.add(ws.slice(i, i + size).join(" "));
  return out;
}

/** Share of three-word sequences two texts have in common (0–1). Catches near-copies. */
export function similarity(a: string, b: string): number {
  const sa = shingles(a);
  const sb = shingles(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let shared = 0;
  for (const s of sa) if (sb.has(s)) shared++;
  return shared / Math.min(sa.size, sb.size);
}
