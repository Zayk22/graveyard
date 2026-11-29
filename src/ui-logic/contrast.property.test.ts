import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { contrastRatio } from "./contrast";
import { TEXT_PAIRS } from "./tokens";

const hexColour = fc
  .integer({ min: 0, max: 0xffffff })
  .map((n) => `#${n.toString(16).padStart(6, "0")}`);

describe("contrastRatio", () => {
  it("is 21 for black on white", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 10);
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 10);
  });

  it("is 1 for a colour on itself", () => {
    expect(contrastRatio("#CBCEC4", "#CBCEC4")).toBe(1);
  });

  it("rejects an invalid hex", () => {
    expect(() => contrastRatio("red", "#000000")).toThrow();
  });

  it("is symmetric", () => {
    fc.assert(
      fc.property(hexColour, hexColour, (a, b) => {
        expect(contrastRatio(a, b)).toBeCloseTo(contrastRatio(b, a), 10);
      }),
    );
  });

  it("is at least 1 and at most 21", () => {
    fc.assert(
      fc.property(hexColour, hexColour, (a, b) => {
        const r = contrastRatio(a, b);
        expect(r).toBeGreaterThanOrEqual(1);
        expect(r).toBeLessThanOrEqual(21 + 1e-9);
      }),
    );
  });

  // Feature: graveyard-ui, Property 11: Contrast.
  // **Validates: Requirements 12.4**
  it.each(TEXT_PAIRS.map((p) => [p.name, p.fg, p.bg] as const))(
    "%s is at least 4.5 to 1",
    (_name, fg, bg) => {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("holds for every pair in TEXT_PAIRS under random selection", () => {
    fc.assert(
      fc.property(fc.constantFrom(...TEXT_PAIRS), (p) => {
        expect(contrastRatio(p.fg, p.bg)).toBeGreaterThanOrEqual(4.5);
      }),
    );
  });
});
