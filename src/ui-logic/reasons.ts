import type { UnparseableMessage } from "../lib/types";

export const FALLBACK_REASON_TEXT = "Something went wrong. Try again.";

const REASON_TEXT = new Map<string, string>([
  ["unsupported currency", "Not in naira"],
  ["invalid amount", "The amount could not be read"],
  ["invalid date", "The date does not exist"],
  ["missing date", "No date found"],
  ["missing merchant", "No merchant name found"],
  ["ambiguous alert type", "Looks like both a debit and a credit"],
  ["unrecognised format", "Does not look like a debit alert"],
  ["input too large", "That is too much text. Paste fewer alerts."],
  ["invalid reference date", FALLBACK_REASON_TEXT],
  ["internal error", FALLBACK_REASON_TEXT],
]);

/** Plain-text explanation for a parser reason. Unknown reasons give the fallback. */
export function reasonText(reason: string): string {
  return REASON_TEXT.get(reason) ?? FALLBACK_REASON_TEXT;
}

const COUNT_WORDS = [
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

/** "one" to "ten" as words, anything else as digits. */
export function countWord(n: number): string {
  if (Number.isInteger(n) && n >= 1 && n <= COUNT_WORDS.length) {
    return COUNT_WORDS[n - 1];
  }
  return String(n);
}

/** True for the whole-input errors returned by parseAlerts. */
export function isWholeInputError(u: UnparseableMessage): boolean {
  return (
    (u.reason === "input too large" || u.reason === "invalid reference date") &&
    u.rawText === ""
  );
}
