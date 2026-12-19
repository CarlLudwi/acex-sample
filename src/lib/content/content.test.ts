import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  canBlindCheck,
  grade,
  hasPassingBlindCheck,
  recordBlindCheck,
  shuffleFor,
  toQuiz,
} from "./blind";
import { checkAll, checkBank, checkItem } from "./checks";
import { isGapCorrect, parsePassage, renderForLearner, shownPart } from "./complete-the-words";
import { contentHash, itemPath, loadStage, writeItem, type LoadedFile } from "./files";
import { clone, emailItem, gapsItem, passageItem, sentenceItem } from "./fixtures.test-helpers";
import { contentItem, type ContentItem } from "./schema";
import { countWords, fleschKincaidGrade, similarity, syllables } from "./text";

function loaded(
  item: ContentItem,
  stage: "items" | "drafts" = "items",
): LoadedFile & { item: ContentItem } {
  return { item, stage, file: itemPath(item, stage, "/repo"), errors: [] };
}
const errors = (item: ContentItem) => checkItem(loaded(item)).filter((i) => i.level === "error");

describe("schema", () => {
  it("accepts the sample items", () => {
    for (const item of [passageItem, gapsItem, sentenceItem, emailItem]) {
      expect(contentItem.safeParse(item).success, item.id).toBe(true);
    }
  });

  it("rejects wrong ids, missing options, and unknown fields", () => {
    expect(contentItem.safeParse({ ...passageItem, id: "ctw-0001" }).success).toBe(false);
    const bad = clone(passageItem);
    bad.content.questions[0]!.options.pop();
    expect(contentItem.safeParse(bad).success).toBe(false);
    expect(contentItem.safeParse({ ...emailItem, extra: true }).success).toBe(false);
  });
});

describe("complete the words", () => {
  it("shows the first half of each damaged word, rounded down", () => {
    expect(shownPart("pressure")).toBe("pres");
    expect(shownPart("plates")).toBe("pla");
    expect(shownPart("of")).toBe("o");
    expect(shownPart("found")).toBe("fo");
  });

  it("parses gaps and renders what the learner sees", () => {
    const parsed = parsePassage(gapsItem.content.passage);
    expect(parsed.errors).toEqual([]);
    expect(parsed.gaps).toHaveLength(10);
    expect(parsed.fullText).not.toContain("[[");
    expect(renderForLearner("The [[crust]] is thin.")).toBe("The cr___ [1] is thin.");
  });

  it("accepts listed spellings and rejects bad markup", () => {
    const [gap] = parsePassage("a [[colour|color]] b").gaps;
    expect(isGapCorrect(gap!, "Color")).toBe(true);
    expect(isGapCorrect(gap!, "colours")).toBe(false);
    expect(parsePassage("a [[x]] b").errors[0]).toMatch(/too short/);
    expect(parsePassage("a [[colour|paint]] b").errors[0]).toMatch(/shown letters/);
  });

  it("requires 10 gaps and a complete first sentence", () => {
    expect(errors(gapsItem)).toEqual([]);
    const tooFew = clone(gapsItem);
    tooFew.content.passage = tooFew.content.passage.replace("[[of]]", "of");
    expect(
      errors(tooFew)
        .map((e) => e.message)
        .join(),
    ).toMatch(/exactly 10/);
    const firstDamaged = clone(gapsItem);
    firstDamaged.content.passage = firstDamaged.content.passage
      .replace("melted", "[[melted]]")
      .replace("[[of]]", "of");
    expect(
      errors(firstDamaged)
        .map((e) => e.message)
        .join(),
    ).toMatch(/first sentence/);
  });
});

describe("item checks", () => {
  it("passes the sample items", () => {
    for (const item of [passageItem, sentenceItem, emailItem])
      expect(errors(item), item.id).toEqual([]);
  });

  it("enforces word limits", () => {
    const short = clone(passageItem);
    short.content.passage = "Too short.";
    expect(
      errors(short)
        .map((e) => e.message)
        .join(),
    ).toMatch(/words; allowed 150–210/);
  });

  it("requires the vocabulary word to be in the passage", () => {
    const bad = clone(passageItem);
    bad.content.questions[4]!.stem = 'The word "abundant" in the passage is closest in meaning to';
    expect(
      errors(bad)
        .map((e) => e.message)
        .join(),
    ).toMatch(/does not appear/);
  });

  it("catches repeated options and misnumbered questions", () => {
    const bad = clone(passageItem);
    bad.content.questions[1]!.options[2] = "The elaiosome";
    bad.content.questions[2]!.id = "q7";
    const messages = errors(bad)
      .map((e) => e.message)
      .join();
    expect(messages).toMatch(/two options are the same/);
    expect(messages).toMatch(/must have id "q3"/);
  });

  it("checks build-a-sentence pieces", () => {
    const bad = clone(sentenceItem);
    bad.content.distractors = ["posted"];
    bad.content.alternatives = [["it", "where", "posted"]];
    const messages = errors(bad)
      .map((e) => e.message)
      .join();
    expect(messages).toMatch(/also a piece/);
    expect(messages).toMatch(/same pieces/);
  });

  it("checks the file location", () => {
    const wrong = {
      ...loaded(passageItem),
      file: "/repo/content/items/reading/wrong/rap-0001.json",
    };
    expect(
      checkItem(wrong)
        .map((e) => e.message)
        .join(),
    ).toMatch(/folder named read-an-academic-passage/);
  });
});

describe("bank checks", () => {
  it("finds duplicate ids and near-copies", () => {
    const copy = { ...clone(passageItem) };
    const issues = checkBank([loaded(passageItem), loaded(copy, "drafts")]);
    expect(issues.some((i) => i.level === "error" && /also used/.test(i.message))).toBe(true);
    const renamed = { ...clone(passageItem), id: "rap-0002" };
    expect(
      checkBank([loaded(passageItem), loaded(renamed)]).some((i) => /Very similar/.test(i.message)),
    ).toBe(true);
  });

  it("reports files that do not parse", () => {
    const broken: LoadedFile = {
      file: "/repo/content/items/x.json",
      stage: "items",
      errors: ["Not valid JSON"],
    };
    expect(checkAll([broken])[0]).toMatchObject({ level: "error", message: "Not valid JSON" });
  });
});

describe("blind checks", () => {
  it("never shows the answer key", () => {
    const quiz = toQuiz(passageItem)!;
    const json = JSON.stringify(quiz);
    expect(json).not.toContain("explanation");
    expect(json).not.toContain('"answer"');
    expect(quiz.kind).toBe("choice");
    const gaps = toQuiz(gapsItem)!;
    expect(gaps.material).not.toContain("pressure");
    expect(toQuiz(emailItem)).toBeNull();
    expect(canBlindCheck(emailItem)).toBe(false);
  });

  it("shuffles pieces into a different but stable order", () => {
    const pieces = ["a", "b", "c", "d"];
    const shuffled = shuffleFor("bas-0001", pieces);
    expect(shuffled).not.toEqual(pieces);
    expect([...shuffled].sort()).toEqual(pieces);
    expect(shuffleFor("bas-0001", pieces)).toEqual(shuffled);
  });

  it("grades choice, gap, and order answers", () => {
    expect(
      grade(passageItem, { answers: { q1: "B", q2: "B", q3: "D", q4: "B", q5: "B" }, flags: [] })
        .result,
    ).toBe("agree");
    const wrong = grade(passageItem, {
      answers: { q1: "A", q2: "B", q3: "D", q4: "B", q5: "B" },
      flags: [],
    });
    expect(wrong).toMatchObject({ result: "disagree", notes: ["q1: solver chose A, key is B"] });

    const words = [
      "of",
      "found",
      "edges",
      "plates",
      "crust",
      "or",
      "pressure",
      "inside",
      "chamber",
      "an",
    ];
    const gapAnswers = Object.fromEntries(words.map((w, i) => [String(i + 1), w]));
    expect(grade(gapsItem, { answers: gapAnswers, flags: [] }).result).toBe("agree");
    const oneWrong = grade(gapsItem, { answers: { ...gapAnswers, "10": "a" }, flags: [] });
    expect(oneWrong).toMatchObject({
      result: "disagree",
      notes: ['gap 10: solver wrote "a", key is "an"'],
    });

    expect(
      grade(sentenceItem, { answers: ["where", "the professor", "posted", "it"], flags: [] })
        .result,
    ).toBe("agree");
    expect(
      grade(sentenceItem, { answers: ["where", "did", "the professor", "post", "it"], flags: [] })
        .result,
    ).toBe("disagree");
    expect(
      grade(sentenceItem, { answers: ["where", "the professor", "posted", "it"], flags: ["maybe"] })
        .result,
    ).toBe("ambiguous");
  });

  it("records a check that goes stale when the content changes", () => {
    const checked = recordBlindCheck(passageItem, "tests", { result: "agree", notes: [] });
    expect(hasPassingBlindCheck(checked)).toBe(true);
    const edited = clone(checked) as typeof passageItem;
    edited.content.questions[0]!.stem = "What is the main topic?";
    expect(hasPassingBlindCheck(edited)).toBe(false);
    expect(contentHash(edited)).not.toBe(contentHash(checked));
  });
});

describe("text measures", () => {
  it("counts words and syllables", () => {
    expect(countWords("The ants' nest isn't far — 2 km.")).toBe(7);
    expect(syllables("the")).toBe(1);
    expect(syllables("elephant")).toBe(3);
  });

  it("gives harder text a higher grade", () => {
    const easy = "The cat sat on the mat. It was a big cat.";
    const hard =
      "Photosynthetic organisms convert electromagnetic radiation into chemical energy through complicated biochemical pathways.";
    expect(fleschKincaidGrade(hard)).toBeGreaterThan(fleschKincaidGrade(easy));
  });

  it("measures shared phrasing", () => {
    expect(similarity("one two three four five", "one two three four five")).toBe(1);
    expect(similarity("one two three four", "five six seven eight")).toBe(0);
  });
});

describe("files", () => {
  const dirs: string[] = [];
  afterAll(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));

  it("writes items in a stable format and loads them back", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "ibt-content-"));
    dirs.push(root);
    const file = itemPath(passageItem, "items", root);
    expect(file).toBe(
      path.join(root, "content/items/reading/read-an-academic-passage/rap-0001.json"),
    );
    await writeItem(file, passageItem);
    const text = await readFile(file, "utf8");
    expect(text.indexOf('"id"')).toBeLessThan(text.indexOf('"task"'));
    expect(text.endsWith("}\n")).toBe(true);
    const [back] = await loadStage("items", root);
    expect(back?.errors).toEqual([]);
    expect(back?.item).toEqual(passageItem);
  });
});
