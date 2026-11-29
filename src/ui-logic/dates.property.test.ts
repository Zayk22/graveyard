import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { addDays, daysBetween, formatDay } from "./dates";

const MS_PER_DAY = 86_400_000;
const START = Date.UTC(1970, 0, 1) / MS_PER_DAY;
const END = Date.UTC(2200, 11, 31) / MS_PER_DAY;

/** Valid ISO dates from 1970 to 2200, built from day numbers. */
const isoArb = fc
  .integer({ min: START, max: END })
  .map((n) => new Date(n * MS_PER_DAY).toISOString().slice(0, 10));

describe("Property 4: date helpers", () => {
  /** **Validates: Requirements 10.2, 10.3** */
  it("daysBetween(a, addDays(a, n)) === n", () => {
    fc.assert(
      fc.property(isoArb, fc.integer({ min: -20000, max: 20000 }), (a, n) => {
        expect(daysBetween(a, addDays(a, n)) + 0).toBe(n + 0);
      }),
      { numRuns: 200 },
    );
  });

  /** **Validates: Requirements 10.2, 10.3** */
  it("daysBetween is antisymmetric", () => {
    fc.assert(
      fc.property(isoArb, isoArb, (a, b) => {
        // Sum avoids the 0 vs -0 distinction that toBe (Object.is) would flag.
        expect(daysBetween(a, b) + daysBetween(b, a)).toBe(0);
      }),
      { numRuns: 200 },
    );
  });

  /** **Validates: Requirements 10.2, 10.3** */
  it("formatDay matches the expected shape and agrees with the year-less form", () => {
    fc.assert(
      fc.property(isoArb, (a) => {
        const full = formatDay(a);
        expect(full).toMatch(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/);
        expect(full.startsWith(formatDay(a, false))).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
