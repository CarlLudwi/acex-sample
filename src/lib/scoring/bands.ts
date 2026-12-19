import type { Cefr, SectionId } from "@config/format/toefl-ibt-2026";
import { BAND_MAX, BAND_MIN, BAND_STEP, cefrByBand, legacyComparison } from "@config/scoring/bands";

export type SectionBands = Record<SectionId, number>;

/** True for 1, 1.5, 2, … 6. */
export function isBand(value: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= BAND_MIN &&
    value <= BAND_MAX &&
    Number.isInteger(value / BAND_STEP)
  );
}

/** Rounds to the nearest half band; a tie rounds up (5.25 → 5.5), as in ETS's example. */
export function roundToHalfBand(value: number): number {
  const rounded = Math.round(value / BAND_STEP) * BAND_STEP;
  return Math.min(BAND_MAX, Math.max(BAND_MIN, rounded));
}

/** Overall band: the average of the four section bands, rounded to the nearest half band. */
export function overallBand(sections: SectionBands): number {
  const values = [sections.reading, sections.listening, sections.writing, sections.speaking];
  for (const value of values) {
    if (!isBand(value)) throw new RangeError(`Not a valid band score: ${value}`);
  }
  return roundToHalfBand(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/** CEFR level for a band. See `cefrByBand.verified` before presenting it as official. */
export function cefrForBand(band: number): Cefr {
  const level = cefrByBand.levels[String(band)];
  if (!level) throw new RangeError(`Not a valid band score: ${band}`);
  return level;
}

/** The pre-2026 total score range (0–120) that ETS lists as comparable to an overall band. */
export function comparableLegacyTotal(band: number): { min: number; max: number } {
  const index = legacyComparison.findIndex((row) => row.band === band);
  const row = legacyComparison[index];
  if (!row) throw new RangeError(`Not a valid band score: ${band}`);
  const higher = legacyComparison[index - 1];
  return { min: row.totalAtLeast, max: higher ? higher.totalAtLeast - 1 : 120 };
}
