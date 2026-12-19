/**
 * Blind checks: a solver that never sees the answer key answers each item, and the answers
 * are compared with the key. Disagreement usually means the item has no single right answer.
 *
 * The same quiz and answer formats serve both ways of solving:
 *  - in Claude Code, a subagent that is given only the exported quiz file (no API key needed);
 *  - a script that sends the quizzes to the Claude API (in the full ACEX repository only).
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { isGapCorrect, parsePassage, renderForLearner } from "./complete-the-words";
import { contentHash } from "./files";
import { isChoiceItem, type ContentItem, type Review } from "./schema";
import { normalize } from "./text";

const LETTERS = ["A", "B", "C", "D"] as const;

export type Quiz =
  | {
      id: string;
      kind: "choice";
      instructions: string;
      material: string;
      questions: { id: string; stem: string; options: string[] }[];
    }
  | { id: string; kind: "gaps"; instructions: string; material: string; gaps: number }
  | { id: string; kind: "order"; instructions: string; material: string; pieces: string[] };

export function canBlindCheck(item: ContentItem): boolean {
  return (
    isChoiceItem(item) || item.task === "complete-the-words" || item.task === "build-a-sentence"
  );
}

/** Deterministic shuffle that never returns the original order (for 2+ distinct pieces). */
export function shuffleFor(id: string, pieces: string[]): string[] {
  const seed = createHash("sha256").update(id).digest();
  const out = [...pieces];
  for (let i = out.length - 1; i > 0; i--) {
    const j = seed[i % seed.length]! % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  if (out.length > 1 && out.every((p, i) => p === pieces[i])) out.push(out.shift()!);
  return out;
}

export function toQuiz(item: ContentItem): Quiz | null {
  if (item.task === "complete-the-words") {
    return {
      id: item.id,
      kind: "gaps",
      instructions:
        "Each numbered gap is a word with its second half missing; the underscores show how many letters are missing. Give the full word for every gap.",
      material: renderForLearner(item.content.passage),
      gaps: parsePassage(item.content.passage).gaps.length,
    };
  }
  if (item.task === "build-a-sentence") {
    const { context, response, distractors } = item.content;
    const pieces = shuffleFor(item.id, [...response.chunks, ...distractors]);
    return {
      id: item.id,
      kind: "order",
      // Learners are told how many pieces are extra, so the answer is unique under that rule.
      instructions: `Put the pieces in order to make the reply a correct, natural sentence. ${
        distractors.length === 0
          ? "Use every piece."
          : `Exactly ${distractors.length} piece${distractors.length > 1 ? "s do" : " does"} not belong; leave ${distractors.length > 1 ? "them" : "it"} out and use all the others.`
      } List the pieces you use, in order.`,
      material: `${context.speaker}: ${context.text}\n${response.speaker}: ${[
        response.before,
        "______",
        response.after,
      ]
        .filter(Boolean)
        .join(" ")}`,
      pieces,
    };
  }
  if (isChoiceItem(item)) {
    const c = item.content as Record<string, unknown>;
    let material: string;
    if (typeof c.passage === "string")
      material = `${c.title ? `${String(c.title)}\n\n` : ""}${c.passage}`;
    else if (typeof c.text === "string")
      material = `${c.title ? `${String(c.title)}\n\n` : ""}${c.text}`;
    else {
      const content = item.content as {
        context: string;
        speakers: { id: string; role: string }[];
        script: { speaker: string; text: string }[];
      };
      const role = (id: string) => content.speakers.find((s) => s.id === id)?.role ?? id;
      material = `${content.context}\n\n(Transcript of the audio)\n${content.script
        .map((line) => `${role(line.speaker)}: ${line.text}`)
        .join("\n")}`;
    }
    return {
      id: item.id,
      kind: "choice",
      instructions: "Answer each question with the letter of the single best option.",
      material,
      questions: item.content.questions.map((q) => ({
        id: q.id,
        stem: q.stem,
        options: q.options.map((o, i) => `${LETTERS[i]}) ${o}`),
      })),
    };
  }
  return null;
}

/** What a solver returns for one item. */
export const solverAnswer = z.object({
  /** choice: { q1: "B" }, gaps: { "1": "word" }, order: ["piece", ...] */
  answers: z.union([z.record(z.string(), z.string()), z.array(z.string())]),
  /** Optional: other answers the solver thinks are also defensible. */
  flags: z.array(z.string()).default([]),
});
export type SolverAnswer = z.infer<typeof solverAnswer>;

export const answerFile = z.object({
  by: z.string().min(1),
  answers: z.record(z.string(), solverAnswer),
});
export type AnswerFile = z.infer<typeof answerFile>;

export interface Grade {
  result: "agree" | "disagree" | "ambiguous";
  notes: string[];
}

export function grade(item: ContentItem, answer: SolverAnswer): Grade {
  const notes: string[] = [];
  const given = answer.answers;

  if (item.task === "complete-the-words") {
    const map = Array.isArray(given) ? {} : given;
    for (const gap of parsePassage(item.content.passage).gaps) {
      const typed = map[String(gap.number)] ?? "";
      if (!isGapCorrect(gap, typed)) {
        notes.push(
          `gap ${gap.number}: solver wrote "${typed}", key is "${gap.accepted.join(" / ")}"`,
        );
      }
    }
  } else if (item.task === "build-a-sentence") {
    const order = Array.isArray(given) ? given : [];
    const key = (list: string[]) => list.map(normalize).join(" ");
    const correct = [item.content.response.chunks, ...item.content.alternatives].map(key);
    if (!correct.includes(key(order))) {
      notes.push(
        `solver built "${order.join(" ")}", key is "${item.content.response.chunks.join(" ")}"`,
      );
    }
  } else if (isChoiceItem(item)) {
    const map = Array.isArray(given) ? {} : given;
    for (const q of item.content.questions) {
      const letter = (map[q.id] ?? "").trim().toUpperCase().slice(0, 1);
      if (letter !== LETTERS[q.answer]) {
        notes.push(`${q.id}: solver chose ${letter || "nothing"}, key is ${LETTERS[q.answer]}`);
      }
    }
  }

  if (notes.length > 0) return { result: "disagree", notes: [...notes, ...answer.flags] };
  if (answer.flags.length > 0) return { result: "ambiguous", notes: answer.flags };
  return { result: "agree", notes: [] };
}

/** The item with its blind-check result recorded. */
export function recordBlindCheck(
  item: ContentItem,
  by: string,
  result: Grade,
  date = new Date(),
): ContentItem {
  const blindCheck: NonNullable<Review["blindCheck"]> = {
    by,
    date: date.toISOString().slice(0, 10),
    contentHash: contentHash(item),
    result: result.result,
    notes: result.notes,
  };
  return { ...item, review: { ...item.review, blindCheck } } as ContentItem;
}

/** True when the item has a passing blind check for its current content. */
export function hasPassingBlindCheck(item: ContentItem): boolean {
  const check = item.review.blindCheck;
  return Boolean(check && check.result === "agree" && check.contentHash === contentHash(item));
}
