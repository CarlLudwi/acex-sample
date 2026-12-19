import { describe, expect, it } from "vitest";
import {
  bandEstimate,
  bandValue,
  chanceCorrect,
  estimateAbility,
  guessChance,
  itemDifficulty,
  levelAtBandStart,
  type Response,
} from "./ability";

const answers = (difficulty: number, guess: number, right: number, wrong: number): Response[] => [
  ...Array.from({ length: right }, () => ({ difficulty, guess, correct: true })),
  ...Array.from({ length: wrong }, () => ({ difficulty, guess, correct: false })),
];

describe("question difficulty", () => {
  it("places a question one step below the middle of its CEFR level", () => {
    expect(itemDifficulty("B2", null)).toBe(-1);
    expect(itemDifficulty("A1", null)).toBe(-4);
    expect(itemDifficulty("C2", null)).toBe(1);
    expect(itemDifficulty("C1+", null)).toBe(itemDifficulty("C1", null));
  });

  it("lets the writer's difficulty guess move it only within its level", () => {
    expect(itemDifficulty("B2", 0.58)).toBeCloseTo(-1); // the typical value for B2
    expect(itemDifficulty("B2", 0.66)).toBeCloseTo(-0.75);
    expect(itemDifficulty("B2", 0.99)).toBeCloseTo(-0.5);
    expect(itemDifficulty("B2", 0.0)).toBeCloseTo(-1.5);
  });

  it("gives a learner in the middle of a level about 73% on that level's questions", () => {
    expect(chanceCorrect(0, itemDifficulty("B2", null), 0)).toBeCloseTo(0.731, 2);
    // One level harder is a coin flip; guessing lifts multiple choice above that.
    expect(chanceCorrect(0, itemDifficulty("C1", null), 0)).toBeCloseTo(0.5);
    expect(chanceCorrect(0, itemDifficulty("C1", null), 0.25)).toBeCloseTo(0.625);
    expect(chanceCorrect(-6, 1, 0.25)).toBeCloseTo(0.25, 2);
  });

  it("knows which tasks can be guessed", () => {
    expect(guessChance("read-an-academic-passage")).toBe(0.25);
    expect(guessChance("listen-and-choose-a-response")).toBe(0.25);
    expect(guessChance("complete-the-words")).toBe(0);
    expect(guessChance("build-a-sentence")).toBe(0);
  });
});

describe("estimating a learner's level", () => {
  it("starts from the broad prior when there are no answers", () => {
    const none = estimateAbility([]);
    expect(none.level).toBeCloseTo(-0.5, 1);
    expect(none.uncertainty).toBeCloseTo(1.5, 1);
  });

  it("goes up with more right answers", () => {
    const levels = [5, 10, 15, 20].map(
      (right) => estimateAbility(answers(-1, 0, right, 20 - right)).level,
    );
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(levels[3]! - levels[0]!).toBeGreaterThan(2);
  });

  it("rates the same number right higher when the questions were harder", () => {
    const easy = estimateAbility(answers(-2, 0.25, 12, 8)).level;
    const hard = estimateAbility(answers(0.5, 0.25, 12, 8)).level;
    expect(hard - easy).toBeGreaterThan(1.5);
  });

  it("discounts right answers that could be lucky guesses", () => {
    const typed = estimateAbility(answers(0, 0, 6, 14)).level;
    const multipleChoice = estimateAbility(answers(0, 0.25, 6, 14)).level;
    expect(multipleChoice).toBeLessThan(typed - 0.5);
  });

  it("becomes more certain with more questions and stays finite at the extremes", () => {
    const few = estimateAbility(answers(-1, 0, 4, 2));
    const many = estimateAbility(answers(-1, 0, 40, 20));
    expect(many.uncertainty).toBeLessThan(few.uncertainty / 2);
    const perfect = estimateAbility(answers(0, 0.25, 50, 0));
    const nothing = estimateAbility(answers(-3, 0, 0, 50));
    expect(perfect.level).toBeGreaterThan(2);
    expect(perfect.level).toBeLessThan(5);
    expect(nothing.level).toBeLessThan(-4);
    expect(perfect).toMatchObject({ questions: 50, correct: 50 });
  });
});

describe("level to band", () => {
  it("follows the band-to-CEFR table", () => {
    // Middle of each level: A1 1.5, A2 2.5, B1 3.5, B2 4.5, C1 5.5, C2 6.
    expect(
      [-3, -2, -1, 0, 1, 2].map((l) => bandEstimate({ level: l, uncertainty: 0 }).band),
    ).toEqual([1.5, 2.5, 3.5, 4.5, 5.5, 6]);
    expect(bandValue(-9)).toBe(1);
    expect(bandValue(9)).toBe(6);
  });

  it("starts each band where the one below ends", () => {
    expect(levelAtBandStart(4)).toBe(-0.5); // the start of B2
    expect(bandEstimate({ level: -0.5, uncertainty: 0 }).band).toBe(4);
    expect(bandEstimate({ level: -0.51, uncertainty: 0 }).band).toBe(3.5);
  });

  it("gives a likely range from the uncertainty", () => {
    expect(bandEstimate({ level: 0, uncertainty: 0.4 })).toEqual({ band: 4.5, low: 4, high: 4.5 });
    expect(bandEstimate({ level: 0.2, uncertainty: 0.6 })).toEqual({ band: 4.5, low: 4, high: 5 });
  });
});
