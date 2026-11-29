import { describe, it, expect } from "vitest";
import type { UnparseableMessage } from "../lib/types";
import { reasonText, countWord, isWholeInputError } from "./reasons";

const FALLBACK = "Something went wrong. Try again.";

const row = (reason: string, rawText: string): UnparseableMessage => ({
  lineNumber: 1,
  reason,
  rawText,
});

describe("reasonText", () => {
  const cases: Array<[string, string]> = [
    ["unsupported currency", "Not in naira"],
    ["invalid amount", "The amount could not be read"],
    ["invalid date", "The date does not exist"],
    ["missing date", "No date found"],
    ["missing merchant", "No merchant name found"],
    ["ambiguous alert type", "Looks like both a debit and a credit"],
    ["unrecognised format", "Does not look like a debit alert"],
    ["input too large", "That is too much text. Paste fewer alerts."],
    ["invalid reference date", FALLBACK],
    ["internal error", FALLBACK],
  ];

  for (const [reason, text] of cases) {
    it(`maps "${reason}"`, () => {
      expect(reasonText(reason)).toBe(text);
    });
  }

  it("maps unknown and empty reasons to the fallback", () => {
    expect(reasonText("something else")).toBe(FALLBACK);
    expect(reasonText("")).toBe(FALLBACK);
    expect(reasonText("constructor")).toBe(FALLBACK);
  });
});

describe("countWord", () => {
  it("spells one to ten", () => {
    const words = [
      "one",
      "two",
      "three",
      "four",
      "five",
      "six",
      "seven",
      "eight",
      "nine",
      "ten",
    ];
    words.forEach((w, i) => expect(countWord(i + 1)).toBe(w));
  });

  it("uses digits above ten", () => {
    expect(countWord(11)).toBe("11");
    expect(countWord(12)).toBe("12");
  });
});

describe("isWholeInputError", () => {
  it("is true for input too large with empty rawText", () => {
    expect(isWholeInputError(row("input too large", ""))).toBe(true);
  });

  it("is true for invalid reference date with empty rawText", () => {
    expect(isWholeInputError(row("invalid reference date", ""))).toBe(true);
  });

  it("is false for internal error", () => {
    expect(isWholeInputError(row("internal error", ""))).toBe(false);
    expect(isWholeInputError(row("internal error", "some text"))).toBe(false);
  });

  it("is false for an ordinary row", () => {
    expect(isWholeInputError(row("missing date", "Amt: NGN 100"))).toBe(false);
  });

  it("is false for a whole-input reason with non-empty rawText", () => {
    expect(isWholeInputError(row("input too large", "x"))).toBe(false);
  });
});
