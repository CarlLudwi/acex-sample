/**
 * Estimates a learner's level from right and wrong answers to questions of known difficulty,
 * and turns that level into a band. Used for Reading, Listening and Build a Sentence.
 *
 * The method is the standard one for adaptive tests (item response theory, with a guessing
 * chance for multiple-choice questions). In plain terms: a right answer to a hard question
 * says more than a right answer to an easy one, and a wrong answer to an easy question says
 * more than a wrong answer to a hard one. All the numbers come from config/scoring/ability.ts.
 */
import type { Cefr, TaskId } from "@config/format/toefl-ibt-2026";
import { abilityScale, fourOptionTasks } from "@config/scoring/ability";
import { BAND_MAX, BAND_MIN } from "@config/scoring/bands";
import { roundToHalfBand } from "./bands";

/** One answered question. */
export interface Response {
  /** The question's difficulty on the level scale. */
  difficulty: number;
  /** Chance of answering correctly by guessing (0 for typed answers). */
  guess: number;
  correct: boolean;
}

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

/**
 * Where a question sits on the scale, from its CEFR label and, if present, the writer's 0–1
 * difficulty guess (which only moves it within its level).
 */
export function itemDifficulty(cefr: Cefr, guess01: number | null): number {
  const level = cefr === "C1+" ? "C1" : cefr;
  const index = LEVELS.indexOf(level);
  let within = 0;
  if (guess01 !== null) {
    // Writers were asked to use about 0.1 for A1 up to 0.9 for C2: 0.16 per level.
    const typical = 0.1 + 0.16 * index;
    within = Math.max(-1, Math.min(1, (guess01 - typical) / 0.16)) * abilityScale.withinLevelSpread;
  }
  return abilityScale.levelCenter[level] + within - abilityScale.masteryOffset;
}

export function guessChance(task: TaskId): number {
  return fourOptionTasks.has(task)
    ? abilityScale.guessing.fourOptions
    : abilityScale.guessing.typed;
}

/** Chance that a learner at `level` answers this question correctly. */
export function chanceCorrect(level: number, difficulty: number, guess: number): number {
  return guess + (1 - guess) / (1 + Math.exp(-(level - difficulty)));
}

// The levels considered, from far below A1 to far above C2.
const GRID_MIN = -6;
const GRID_MAX = 5;
const GRID_STEP = 0.05;

export interface AbilityEstimate {
  /** Most likely level on the scale. */
  level: number;
  /** How uncertain it is: roughly two thirds of the time the true level is within ± this. */
  uncertainty: number;
  questions: number;
  correct: number;
}

/**
 * The learner's most likely level given their answers: every candidate level is weighed by
 * how well it explains the pattern of right and wrong answers, starting from the broad prior.
 */
export function estimateAbility(responses: Response[]): AbilityEstimate {
  const { mean, sd } = abilityScale.prior;
  const levels: number[] = [];
  const logWeights: number[] = [];
  for (let level = GRID_MIN; level <= GRID_MAX + 1e-9; level += GRID_STEP) {
    let log = -((level - mean) ** 2) / (2 * sd * sd);
    for (const r of responses) {
      const p = chanceCorrect(level, r.difficulty, r.guess);
      log += Math.log(r.correct ? p : 1 - p);
    }
    levels.push(level);
    logWeights.push(log);
  }
  const top = Math.max(...logWeights);
  const weights = logWeights.map((l) => Math.exp(l - top));
  const total = weights.reduce((a, b) => a + b, 0);
  const level = levels.reduce((sum, l, i) => sum + l * weights[i]!, 0) / total;
  const variance = levels.reduce((sum, l, i) => sum + (l - level) ** 2 * weights[i]!, 0) / total;
  return {
    level,
    uncertainty: Math.sqrt(variance),
    questions: responses.length,
    correct: responses.filter((r) => r.correct).length,
  };
}

/** A level on the scale as a band value, not yet rounded (kept within 1–6). */
export function bandValue(level: number): number {
  return Math.min(BAND_MAX, Math.max(BAND_MIN, level + abilityScale.bandAtZero));
}

/** The level at which a band starts, e.g. band 4 starts at −0.5. */
export function levelAtBandStart(band: number): number {
  // roundToHalfBand rounds a value up from x.25 and x.75.
  return band - 0.25 - abilityScale.bandAtZero;
}

export interface BandEstimate {
  band: number;
  /** A likely range, in half bands: the estimate minus and plus its uncertainty. */
  low: number;
  high: number;
}

export function bandEstimate(
  estimate: Pick<AbilityEstimate, "level" | "uncertainty">,
): BandEstimate {
  return {
    band: roundToHalfBand(bandValue(estimate.level)),
    low: roundToHalfBand(bandValue(estimate.level - estimate.uncertainty)),
    high: roundToHalfBand(bandValue(estimate.level + estimate.uncertainty)),
  };
}
