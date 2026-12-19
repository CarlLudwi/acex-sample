/**
 * Complete the Words passages mark damaged words as `[[word]]` or `[[word|other|spellings]]`.
 * Learners see the first half of the letters (rounded down) and type the rest.
 */

export interface Gap {
  /** 1-based position among the gaps. */
  number: number;
  word: string;
  /** All accepted full words, the main one first. */
  accepted: string[];
  /** Letters shown to the learner. */
  shown: string;
  /** Letters the learner must type (for the main word). */
  missing: string;
}

export type Segment = { kind: "text"; text: string } | { kind: "gap"; gap: Gap };

export interface ParsedPassage {
  segments: Segment[];
  gaps: Gap[];
  /** The passage with every word complete. */
  fullText: string;
  /** Problems with the markup itself. */
  errors: string[];
}

const GAP = /\[\[([^\]]*)\]\]/g;

export function shownPart(word: string): string {
  return word.slice(0, Math.floor(word.length / 2));
}

export function parsePassage(passage: string): ParsedPassage {
  const segments: Segment[] = [];
  const gaps: Gap[] = [];
  const errors: string[] = [];
  let last = 0;

  for (const match of passage.matchAll(GAP)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ kind: "text", text: passage.slice(last, index) });
    last = index + match[0].length;

    const accepted = (match[1] ?? "").split("|").map((w) => w.trim());
    const word = accepted[0] ?? "";
    const number = gaps.length + 1;
    if (accepted.some((w) => !/^[A-Za-z]+(?:['’-][A-Za-z]+)*$/.test(w))) {
      errors.push(`Gap ${number} "${match[0]}" must contain letters only`);
      continue;
    }
    if (word.length < 2) {
      errors.push(`Gap ${number} "${word}" is too short to damage`);
      continue;
    }
    const shown = shownPart(word);
    for (const other of accepted.slice(1)) {
      if (!other.toLowerCase().startsWith(shown.toLowerCase())) {
        errors.push(`Gap ${number}: "${other}" does not start with the shown letters "${shown}"`);
      }
    }
    const gap: Gap = { number, word, accepted, shown, missing: word.slice(shown.length) };
    gaps.push(gap);
    segments.push({ kind: "gap", gap });
  }
  if (last < passage.length) segments.push({ kind: "text", text: passage.slice(last) });
  if (passage.replace(GAP, "").includes("[[") || passage.replace(GAP, "").includes("]]")) {
    errors.push("Unbalanced [[ ]] markup");
  }

  const fullText = segments.map((s) => (s.kind === "text" ? s.text : s.gap.word)).join("");
  return { segments, gaps, fullText, errors };
}

/** The passage as a learner sees it, e.g. "pro___ [3]". Used for blind checks. */
export function renderForLearner(passage: string): string {
  return parsePassage(passage)
    .segments.map((s) =>
      s.kind === "text"
        ? s.text
        : `${s.gap.shown}${"_".repeat(s.gap.missing.length)} [${s.gap.number}]`,
    )
    .join("");
}

export function isGapCorrect(gap: Gap, typed: string): boolean {
  const answer = typed.trim().toLowerCase();
  return gap.accepted.some((w) => w.toLowerCase() === answer);
}
