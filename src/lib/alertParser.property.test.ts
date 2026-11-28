import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { parseAlerts, parseNgnAmount } from "./alertParser";
import { formatNaira } from "./formatNaira";

/** ISO-8601 date string (YYYY-MM-DD) between 2000-01-01 and 2099-12-31. */
const isoDateArbitrary = fc
  .date({
    min: new Date("2000-01-01T00:00:00.000Z"),
    max: new Date("2099-12-31T00:00:00.000Z"),
    noInvalidDate: true,
  })
  .map((d) => d.toISOString().slice(0, 10));

describe("alertParser properties", () => {
  // Feature: graveyard-core-logic, Property 1: formatNaira/parseNgnAmount round-trip
  // **Validates: Requirements 2.4**
  it("Property 1: parseNgnAmount(formatNaira(kobo)) returns the same kobo", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 999_999_999 }), (kobo) => {
        const result = parseNgnAmount(formatNaira(kobo));
        expect(result).toEqual({ ok: true, kobo });
      }),
      { numRuns: 100 }
    );
  });

  // Feature: graveyard-core-logic, Property 2: Parser never throws
  // **Validates: Requirements 1.16**
  it("Property 2: parseAlerts never throws and returns a ParseResult", () => {
    fc.assert(
      fc.property(fc.string(), isoDateArbitrary, (text, refDate) => {
        let result: ReturnType<typeof parseAlerts> | undefined;
        expect(() => {
          result = parseAlerts(text, refDate);
        }).not.toThrow();
        expect(result).toBeDefined();
        expect(Array.isArray(result!.records)).toBe(true);
        expect(Array.isArray(result!.unparseable)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });
});
