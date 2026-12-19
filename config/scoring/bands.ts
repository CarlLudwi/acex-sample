/**
 * Score scale for tests taken on or after 2026-01-21.
 *
 * Verified on 2026-11-11 from ETS's "Understanding your scores" page:
 *  - each section is reported on a 1–6 scale in half-point steps;
 *  - the overall score is the average of the four sections, rounded to the nearest half band
 *    (ETS's example: an average of 5.25 gives 5.5);
 *  - a comparable 0–120 score is reported for a two-year transition period after January 2026;
 *  - the comparison table below.
 */

import type { Cefr, SectionId } from "../format/toefl-ibt-2026";

export const BAND_MIN = 1;
export const BAND_MAX = 6;
export const BAND_STEP = 0.5;

/** 1, 1.5, 2, … 6 */
export const BANDS: readonly number[] = Array.from(
  { length: (BAND_MAX - BAND_MIN) / BAND_STEP + 1 },
  (_, i) => BAND_MIN + i * BAND_STEP,
);

/**
 * CEFR level for each band.
 *
 * UNVERIFIED: this mapping is widely reported but was not on the ETS pages read for this file.
 * Confirm it against ETS before showing CEFR levels as more than an indication.
 */
export const cefrByBand: { verified: boolean; levels: Record<string, Cefr> } = {
  verified: false,
  levels: {
    "6": "C2",
    "5.5": "C1",
    "5": "C1",
    "4.5": "B2",
    "4": "B2",
    "3.5": "B1",
    "3": "B1",
    "2.5": "A2",
    "2": "A2",
    "1.5": "A1",
    "1": "A1",
  },
};

export interface LegacyComparisonRow {
  band: number;
  /** Matching range on the pre-2026 section scale (0–30). */
  sections: Record<SectionId, readonly [number, number]>;
  /** Lowest pre-2026 total (0–120) that corresponds to this overall band. */
  totalAtLeast: number;
}

/** ETS's comparison between the 1–6 bands and the pre-2026 scores. Highest band first. */
export const legacyComparison: readonly LegacyComparisonRow[] = [
  {
    band: 6,
    sections: { reading: [29, 30], listening: [28, 30], speaking: [28, 30], writing: [29, 30] },
    totalAtLeast: 114,
  },
  {
    band: 5.5,
    sections: { reading: [27, 28], listening: [26, 27], speaking: [27, 27], writing: [27, 28] },
    totalAtLeast: 107,
  },
  {
    band: 5,
    sections: { reading: [24, 26], listening: [22, 25], speaking: [25, 26], writing: [24, 26] },
    totalAtLeast: 95,
  },
  {
    band: 4.5,
    sections: { reading: [22, 23], listening: [20, 21], speaking: [23, 24], writing: [21, 23] },
    totalAtLeast: 86,
  },
  {
    band: 4,
    sections: { reading: [18, 21], listening: [17, 19], speaking: [20, 22], writing: [17, 20] },
    totalAtLeast: 72,
  },
  {
    band: 3.5,
    sections: { reading: [12, 17], listening: [13, 16], speaking: [18, 19], writing: [15, 16] },
    totalAtLeast: 58,
  },
  {
    band: 3,
    sections: { reading: [6, 11], listening: [9, 12], speaking: [16, 17], writing: [13, 14] },
    totalAtLeast: 44,
  },
  {
    band: 2.5,
    sections: { reading: [4, 5], listening: [6, 8], speaking: [13, 15], writing: [11, 12] },
    totalAtLeast: 34,
  },
  {
    band: 2,
    sections: { reading: [3, 3], listening: [4, 5], speaking: [10, 12], writing: [7, 10] },
    totalAtLeast: 24,
  },
  {
    band: 1.5,
    sections: { reading: [2, 2], listening: [2, 3], speaking: [5, 9], writing: [3, 6] },
    totalAtLeast: 12,
  },
  {
    band: 1,
    sections: { reading: [0, 1], listening: [0, 1], speaking: [0, 4], writing: [0, 2] },
    totalAtLeast: 0,
  },
];
