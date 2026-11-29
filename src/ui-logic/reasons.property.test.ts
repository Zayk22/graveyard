import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { reasonText } from "./reasons";

const FALLBACK = "Something went wrong. Try again.";

const KNOWN = [
  "unsupported currency",
  "invalid amount",
  "invalid date",
  "missing date",
  "missing merchant",
  "ambiguous alert type",
  "unrecognised format",
  "input too large",
  "invalid reference date",
  "internal error",
];

describe("Property 6: reason mapping is total", () => {
  /** **Validates: Requirements 8.2** */
  it("returns a non-empty string for any string", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const out = reasonText(s);
        expect(typeof out).toBe("string");
        expect(out.length).toBeGreaterThan(0);
      })
    );
  });

  /** **Validates: Requirements 8.2** */
  it("returns the fallback for any unknown reason", () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.string(), fc.constantFrom("constructor", "__proto__", "toString")),
        (s) => {
          fc.pre(!KNOWN.includes(s));
          expect(reasonText(s)).toBe(FALLBACK);
        }
      )
    );
  });
});
