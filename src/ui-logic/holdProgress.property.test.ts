import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { holdProgress } from "./holdProgress";

describe("holdProgress", () => {
  it("is 0 at the start, 0.5 halfway and 1 at 1000 ms", () => {
    expect(holdProgress(0)).toBe(0);
    expect(holdProgress(500)).toBe(0.5);
    expect(holdProgress(1000)).toBe(1);
  });

  it("treats negative elapsed time as 0", () => {
    expect(holdProgress(-50)).toBe(0);
  });

  // Feature: graveyard-ui, Property 9: Hold progress is clamped.
  // **Validates: Requirements 5.2**
  it("stays within 0 and 1 for any elapsed time", () => {
    fc.assert(
      fc.property(fc.double({ min: -1e9, max: 1e9, noNaN: true }), (ms) => {
        const p = holdProgress(ms);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(1);
      }),
    );
  });

  it("is monotonic non-decreasing", () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1e6, max: 1e6, noNaN: true }),
        fc.double({ min: -1e6, max: 1e6, noNaN: true }),
        (a, b) => {
          const lo = Math.min(a, b);
          const hi = Math.max(a, b);
          expect(holdProgress(lo)).toBeLessThanOrEqual(holdProgress(hi));
        },
      ),
    );
  });

  it("equals 1 for any elapsed time at or above 1000 ms", () => {
    fc.assert(
      fc.property(fc.double({ min: 1000, max: 1e9, noNaN: true }), (ms) => {
        expect(holdProgress(ms)).toBe(1);
      }),
    );
  });
});
