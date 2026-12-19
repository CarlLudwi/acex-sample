import { describe, expect, it } from "vitest";
import { BANDS, legacyComparison } from "@config/scoring/bands";
import { cefrForBand, comparableLegacyTotal, isBand, overallBand, roundToHalfBand } from "./bands";

describe("band scale", () => {
  it("has eleven half-point steps from 1 to 6", () => {
    expect(BANDS).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]);
    expect(BANDS.every(isBand)).toBe(true);
  });

  it("rejects values off the scale", () => {
    for (const value of [0, 0.5, 6.5, 4.25, Number.NaN]) expect(isBand(value)).toBe(false);
  });
});

describe("roundToHalfBand", () => {
  it("rounds a tie up, as in the ETS example (5.25 → 5.5)", () => {
    expect(roundToHalfBand(5.25)).toBe(5.5);
    expect(roundToHalfBand(4.75)).toBe(5);
  });

  it("rounds to the nearest half band and stays on the scale", () => {
    expect(roundToHalfBand(4.125)).toBe(4);
    expect(roundToHalfBand(4.375)).toBe(4.5);
    expect(roundToHalfBand(0.2)).toBe(1);
    expect(roundToHalfBand(7)).toBe(6);
  });
});

describe("overallBand", () => {
  it("averages the four sections", () => {
    expect(overallBand({ reading: 5, listening: 5.5, writing: 5, speaking: 5.5 })).toBe(5.5);
    expect(overallBand({ reading: 4, listening: 4, writing: 4, speaking: 4.5 })).toBe(4);
    expect(overallBand({ reading: 6, listening: 6, writing: 6, speaking: 6 })).toBe(6);
  });

  it("refuses section scores that are not bands", () => {
    expect(() => overallBand({ reading: 4.2, listening: 4, writing: 4, speaking: 4 })).toThrow(
      RangeError,
    );
  });
});

describe("comparisons", () => {
  it("gives a CEFR level for every band", () => {
    expect(cefrForBand(6)).toBe("C2");
    expect(cefrForBand(4)).toBe("B2");
    expect(() => cefrForBand(4.25)).toThrow(RangeError);
    for (const band of BANDS) expect(cefrForBand(band)).toBeTruthy();
  });

  it("maps overall bands to the pre-2026 total without gaps or overlaps", () => {
    expect(comparableLegacyTotal(6)).toEqual({ min: 114, max: 120 });
    expect(comparableLegacyTotal(5)).toEqual({ min: 95, max: 106 });
    expect(comparableLegacyTotal(1)).toEqual({ min: 0, max: 11 });
    const ascending = [...BANDS].map(comparableLegacyTotal);
    for (let i = 1; i < ascending.length; i++) {
      expect(ascending[i]!.min).toBe(ascending[i - 1]!.max + 1);
    }
  });

  it("keeps the comparison table in step with the band scale", () => {
    expect(legacyComparison.map((row) => row.band)).toEqual([...BANDS].reverse());
  });
});
