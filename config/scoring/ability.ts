/**
 * How answers become band scores. Everything here is this project's own estimate.
 *
 * ETS does not publish how it converts answers to the 1–6 bands. It does say that Reading and
 * Listening are adaptive, which means a raw count of right answers cannot be compared between
 * test takers who saw the easier and the harder second stage. So this project estimates a
 * learner's level the way adaptive tests generally do: from which questions were answered
 * correctly and how hard those questions are.
 *
 * The scale: a learner's level and a question's difficulty are numbers on one line, where one
 * step is one CEFR level. A learner in the middle of B2 is at 0; the middle of C1 is at 1; and
 * so on. Bands sit on the same line (B2 is band 4–4.5, C1 is 5–5.5).
 *
 * None of these numbers has been checked against real results. They are meant to be replaced:
 * once learners have answered the questions, each question's difficulty can be measured from
 * their answers instead of guessed from its CEFR label.
 *
 * Bump `version` when any number changes; it is stored with every mock test result.
 */
import type { Cefr, SectionId, TaskId } from "../format/toefl-ibt-2026";

type Level = Exclude<Cefr, "C1+">;

export const abilityScale = {
  version: "ability-1",

  /** The middle of each CEFR level on the scale. */
  levelCenter: { A1: -3, A2: -2, B1: -1, B2: 0, C1: 1, C2: 2 } satisfies Record<Level, number>,

  /**
   * A question labelled with a level sits this far below the middle of that level, so that a
   * learner in the middle of the level answers about 73% of such questions correctly (before
   * any lucky guesses), rather than 50%.
   */
  masteryOffset: 1,

  /**
   * Items carry a 0–1 difficulty guess as well as a CEFR label. Within a level, that guess
   * moves a question at most this far up or down the scale.
   */
  withinLevelSpread: 0.5,

  /** Chance of a right answer by guessing alone. */
  guessing: { fourOptions: 0.25, typed: 0 },

  /**
   * What is assumed about a learner before any answer is seen: most likely around B1–B2, but
   * anything from A1 to C2 is plausible. It matters less with every question answered.
   */
  prior: { mean: -0.5, sd: 1.5 },

  /** The band (before rounding to half bands) at 0 on the scale. Band = level + this. */
  bandAtZero: 4.25,

  /** Fewer scored questions than this and no band is reported. */
  minQuestions: 10,

  unverified: [
    "The whole scale: level centres, the 73% mastery assumption and the guessing chances.",
    "Question difficulties come from CEFR labels chosen by the question writers, not from data.",
    "The link between the scale and bands follows the band-to-CEFR table, which is itself unconfirmed.",
  ],
} as const;

/** Which tasks can be answered correctly by picking one of four options at random. */
export const fourOptionTasks: ReadonlySet<TaskId> = new Set<TaskId>([
  "read-in-daily-life",
  "read-an-academic-passage",
  "listen-and-choose-a-response",
  "listen-to-a-conversation",
  "listen-to-an-announcement",
  "listen-to-an-academic-talk",
]);

/**
 * How much each part of Writing and Speaking counts toward the section band. The weights are
 * the raw points ETS gives each part in its 2026 blueprint (Writing: 10 + 5 + 5; Speaking:
 * 35 + 20).
 */
export const sectionWeights = {
  writing: { "build-a-sentence": 10, "write-an-email": 5, "write-for-an-academic-discussion": 5 },
  speaking: { "listen-and-repeat": 35, "take-an-interview": 20 },
} as const satisfies Partial<Record<SectionId, Partial<Record<TaskId, number>>>>;

/**
 * A rubric score from 0 to 5 (an essay, a spoken answer, a repeated sentence) as a band:
 * band = 1 + score, so 5 is band 6 and 3 is band 4. UNVERIFIED: a simple, readable choice.
 */
export const bandPerRubricPoint = { base: 1, perPoint: 1 } as const;
