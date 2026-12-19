/**
 * Quality checks for the question bank. No API key needed.
 *
 *  - error:   the item must not be used until it is fixed (fails `content:check` and CI)
 *  - warning: worth a look, but allowed
 */
import path from "node:path";
import { blueprints } from "@config/blueprints";
import { parsePassage } from "./complete-the-words";
import { contentHash, type LoadedFile } from "./files";
import { ID_PREFIX, SECTION_OF_TASK, isChoiceItem, type ContentItem } from "./schema";
import { countWords, fleschKincaidGrade, normalize, similarity } from "./text";

export type Level = "error" | "warning";

export interface Issue {
  level: Level;
  file: string;
  id?: string;
  message: string;
}

/** The text a learner reads or hears; used for length, readability and duplicate checks. */
export function mainText(item: ContentItem): string {
  switch (item.task) {
    case "complete-the-words":
      return parsePassage(item.content.passage).fullText;
    case "read-in-daily-life":
      return item.content.text;
    case "read-an-academic-passage":
      return item.content.passage;
    case "listen-and-choose-a-response":
    case "listen-to-a-conversation":
    case "listen-to-an-announcement":
    case "listen-to-an-academic-talk":
      return item.content.script.map((line) => line.text).join(" ");
    case "build-a-sentence":
      return [item.content.context.text, ...item.content.response.chunks].join(" ");
    case "write-an-email":
      return [item.content.scenario, ...item.content.tasks].join(" ");
    case "write-for-an-academic-discussion":
      return [item.content.professor.post, ...item.content.students.map((s) => s.post)].join(" ");
    case "listen-and-repeat":
      return item.content.sentences.map((s) => s.text).join(" ");
    case "take-an-interview":
      return [item.content.scenario, ...item.content.questions.map((q) => q.text)].join(" ");
    default: {
      const unknownTask: never = item;
      return unknownTask;
    }
  }
}

function inRange(value: number, range: { min: number; max: number }): boolean {
  return value >= range.min && value <= range.max;
}

const LETTERS = ["A", "B", "C", "D"] as const;

export function checkItem(loaded: LoadedFile & { item: ContentItem }): Issue[] {
  const { item, file, stage } = loaded;
  const issues: Issue[] = [];
  const add = (level: Level, message: string) => issues.push({ level, file, id: item.id, message });

  // Location
  if (path.basename(file) !== `${item.id}.json`) add("error", `File name must be ${item.id}.json`);
  const folder = path.basename(path.dirname(file));
  if (folder !== item.task) add("error", `File must be in a folder named ${item.task}`);
  if (
    stage === "items" &&
    path.basename(path.dirname(path.dirname(file))) !== SECTION_OF_TASK[item.task]
  ) {
    add("error", `File must be under content/items/${SECTION_OF_TASK[item.task]}/${item.task}/`);
  }
  if (!item.id.startsWith(`${ID_PREFIX[item.task]}-`))
    add("error", `Id must start with ${ID_PREFIX[item.task]}-`);

  // Length and readability
  const blueprint = blueprints[item.task];
  const text = mainText(item);
  if (blueprint.words) {
    const n = countWords(text);
    if (!inRange(n, blueprint.words.range)) {
      const { min, max } = blueprint.words.range;
      add("error", `${blueprint.words.field} has ${n} words; allowed ${min}–${max}`);
    }
  }
  if (blueprint.readability && ["B1", "B2", "C1", "C2"].includes(item.cefr)) {
    const band = item.cefr.startsWith("C") ? "high" : "medium";
    const range = blueprint.readability[band];
    const grade = fleschKincaidGrade(text);
    if (!inRange(grade, range)) {
      add(
        "warning",
        `Readability grade ${grade.toFixed(1)} is outside ${range.min}–${range.max} expected for ${item.cefr}`,
      );
    }
  }

  // Multiple choice
  if (isChoiceItem(item)) {
    item.content.questions.forEach((q, i) => {
      if (q.id !== `q${i + 1}`)
        add("error", `Question ${i + 1} must have id "q${i + 1}" (has "${q.id}")`);
      const seen = new Set(q.options.map((o) => normalize(o)));
      if (seen.size !== q.options.length) add("error", `${q.id}: two options are the same`);
      if (q.type === "vocabulary") {
        const quoted = /["“]([^"”]+)["”]/.exec(q.stem)?.[1];
        const source =
          "passage" in item.content
            ? item.content.passage
            : "text" in item.content
              ? item.content.text
              : text;
        if (!quoted)
          add("error", `${q.id}: a vocabulary question must quote the word, e.g. The word "X"`);
        else if (!source.toLowerCase().includes(quoted.toLowerCase())) {
          add("error", `${q.id}: the word "${quoted}" does not appear in the text`);
        }
      }
      const lengths = q.options.map((o) => o.length);
      const longest = Math.max(...lengths);
      if (lengths[q.answer] === longest && longest > 1.6 * Math.min(...lengths) && longest > 30) {
        add(
          "warning",
          `${q.id}: the correct option (${LETTERS[q.answer]}) is much longer than the others`,
        );
      }
    });
  }

  // Task-specific
  switch (item.task) {
    case "complete-the-words": {
      const parsed = parsePassage(item.content.passage);
      for (const error of parsed.errors) add("error", error);
      if (parsed.gaps.length !== 10)
        add("error", `Needs exactly 10 damaged words (has ${parsed.gaps.length})`);
      const first = item.content.passage.split(/(?<=[.!?])\s+/)[0] ?? "";
      if (first.includes("[["))
        add("error", "The first sentence must be complete (no damaged words)");
      for (const gap of parsed.gaps) {
        if (/^[A-Z]/.test(gap.word)) {
          const before = item.content.passage.split(`[[${gap.accepted.join("|")}]]`)[0] ?? "";
          if (!/[.!?]\s*$/.test(before))
            add("warning", `Gap ${gap.number} "${gap.word}" looks like a proper noun`);
        }
      }
      break;
    }
    case "build-a-sentence": {
      const { chunks } = item.content.response;
      const key = (list: string[]) => list.map((c) => normalize(c)).join(" | ");
      if (new Set(chunks.map((c) => normalize(c))).size !== chunks.length) {
        add("error", "Two pieces are the same; the order would be ambiguous");
      }
      for (const d of item.content.distractors) {
        if (chunks.some((c) => normalize(c) === normalize(d)))
          add("error", `Distractor "${d}" is also a piece`);
      }
      const sorted = (list: string[]) =>
        [...list]
          .map((c) => normalize(c))
          .sort()
          .join("|");
      for (const alt of item.content.alternatives) {
        if (sorted(alt) !== sorted(chunks))
          add("error", "An alternative order must use exactly the same pieces");
        else if (key(alt) === key(chunks))
          add("error", "An alternative order repeats the main order");
      }
      const full = [item.content.response.before, ...chunks, item.content.response.after].join(" ");
      if (countWords(full) > 25) add("warning", "The reply is long for this task (over 25 words)");
      break;
    }
    case "listen-and-choose-a-response":
    case "listen-to-a-conversation":
    case "listen-to-an-announcement":
    case "listen-to-an-academic-talk": {
      const ids = item.content.speakers.map((s) => s.id);
      if (new Set(ids).size !== ids.length) add("error", "Speaker ids must be unique");
      for (const line of item.content.script) {
        if (!ids.includes(line.speaker))
          add("error", `Script uses speaker ${line.speaker}, who is not listed`);
      }
      if (
        item.task === "listen-to-a-conversation" &&
        new Set(item.content.script.map((l) => l.speaker)).size < 2
      ) {
        add("error", "A conversation needs two speakers");
      }
      // Listeners only learn a name if someone says it, so questions must not rely on others.
      const spoken = item.content.script.map((l) => l.text).join(" ");
      for (const s of item.content.speakers) {
        if (!s.name || new RegExp(`\\b${s.name}\\b`).test(spoken)) continue;
        for (const q of item.content.questions) {
          if (new RegExp(`\\b${s.name}\\b`).test([q.stem, ...q.options].join(" "))) {
            add(
              "error",
              `${q.id} names "${s.name}", but that name is never said in the audio; use "the man", "the woman" or the speaker's role`,
            );
          }
        }
      }
      break;
    }
    case "write-for-an-academic-discussion": {
      const prof = countWords(item.content.professor.post);
      if (!inRange(prof, { min: 60, max: 120 }))
        add("warning", `Professor's post has ${prof} words; aim for 60–120`);
      item.content.students.forEach((s) => {
        const n = countWords(s.post);
        if (!inRange(n, { min: 40, max: 90 }))
          add("warning", `${s.name}'s post has ${n} words; aim for 40–90`);
      });
      break;
    }
    case "write-an-email": {
      const n = countWords(item.content.scenario);
      if (!inRange(n, { min: 30, max: 130 }))
        add("warning", `Scenario has ${n} words; aim for 30–130`);
      break;
    }
    case "listen-and-repeat": {
      const lengths = item.content.sentences.map((s) => countWords(s.text));
      if ((lengths.at(-1) ?? 0) <= (lengths[0] ?? 0))
        add("warning", "Sentences should get longer from first to last");
      lengths.forEach((n, i) => {
        if (!inRange(n, { min: 3, max: 25 }))
          add("warning", `Sentence ${i + 1} has ${n} words; aim for 3–25`);
      });
      break;
    }
    default:
      break;
  }

  // Reviews
  const hash = contentHash(item);
  const blind = item.review.blindCheck;
  if (blind) {
    if (blind.contentHash !== hash) add("warning", "Changed since the blind check; run it again");
    else if (blind.result === "disagree") {
      add(
        stage === "items" ? "error" : "warning",
        `Blind check disagreed with the answer key: ${blind.notes.join("; ")}`,
      );
    } else if (blind.result === "ambiguous") {
      add("warning", `Blind check found another possible answer: ${blind.notes.join("; ")}`);
    }
  }
  if (item.review.human && item.review.human.contentHash !== hash) {
    add("warning", "Changed since the human review; review it again");
  }
  return issues;
}

/** Checks across the whole bank: duplicate ids, near-copies, and answer-position balance. */
export function checkBank(files: (LoadedFile & { item: ContentItem })[]): Issue[] {
  const issues: Issue[] = [];
  const byId = new Map<string, string>();
  for (const { item, file } of files) {
    const other = byId.get(item.id);
    if (other)
      issues.push({ level: "error", file, id: item.id, message: `Id is also used by ${other}` });
    else byId.set(item.id, file);
  }

  const texts = files.map((f) => ({ ...f, text: mainText(f.item) }));
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i]!;
      const b = texts[j]!;
      if (a.item.task !== b.item.task || a.item.id === b.item.id) continue;
      const score = similarity(a.text, b.text);
      if (score > 0.5) {
        issues.push({
          level: "warning",
          file: b.file,
          id: b.item.id,
          message: `Very similar to ${a.item.id} (${Math.round(score * 100)}% shared phrases)`,
        });
      }
    }
  }

  const positions = new Map<string, number[]>();
  for (const { item } of files) {
    if (!isChoiceItem(item)) continue;
    const counts = positions.get(item.task) ?? [0, 0, 0, 0];
    for (const q of item.content.questions) counts[q.answer] = (counts[q.answer] ?? 0) + 1;
    positions.set(item.task, counts);
  }
  for (const [task, counts] of positions) {
    const total = counts.reduce((a, b) => a + b, 0);
    if (total < 12) continue;
    counts.forEach((n, i) => {
      if (n / total > 0.4) {
        issues.push({
          level: "warning",
          file: `content/**/${task}`,
          message: `${task}: ${Math.round((100 * n) / total)}% of answers are ${LETTERS[i]}; spread them out`,
        });
      }
    });
  }
  return issues;
}

export function withItems(files: LoadedFile[]): (LoadedFile & { item: ContentItem })[] {
  return files.filter((f): f is LoadedFile & { item: ContentItem } => Boolean(f.item));
}

/** Runs every check over loaded files, including files that failed to parse. */
export function checkAll(files: LoadedFile[]): Issue[] {
  const parsed = withItems(files);
  const issues: Issue[] = files.flatMap((f) =>
    f.errors.map((message) => ({ level: "error" as const, file: f.file, message })),
  );
  for (const f of parsed) issues.push(...checkItem(f));
  issues.push(...checkBank(parsed));
  return issues;
}
