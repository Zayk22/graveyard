import { formatNaira } from "../lib/index";
import type { Haunting } from "../lib/types";
import { daysBetween, formatDay } from "./dates";
import type { ExorcisedRecord, StoneState } from "./types";

function chargesWord(n: number): string {
  return n === 1 ? "1 charge" : `${n} charges`;
}

function daysWord(n: number): string {
  return n === 1 ? "1 day" : `${n} days`;
}

const TAIL = {
  weekly: "It strikes every week.",
  monthly: "It is still breathing.",
  yearly: "It only wakes once a year.",
} as const;

/** Epitaph for a stone, built only from data. */
export function epitaph(
  h: Haunting,
  state: StoneState,
  exorcisedOn?: string,
): string {
  if (state === "risen" && exorcisedOn !== undefined) {
    const later = h.sourceCharges
      .filter((c) => c.date > exorcisedOn)
      .map((c) => c.date)
      .sort()[0];
    if (later !== undefined) {
      const days = daysBetween(exorcisedOn, later);
      return `It came back. Charged again ${daysWord(days)} after you exorcised it.`;
    }
  }

  const paid = formatNaira(
    h.sourceCharges.reduce((sum, c) => sum + c.amount, 0),
  );
  const head = `Here lies ${paid}, taken by ${h.displayName} in ${chargesWord(h.sourceCharges.length)}.`;

  if (state === "lapsed") {
    return `${head} Went quiet on ${formatDay(h.nextExpectedDate, false)}. Resting, or hiding?`;
  }
  return `${head} ${TAIL[h.interval]}`;
}

/** Epitaph for a card in the graveyard. */
export function buriedEpitaph(rec: ExorcisedRecord): string {
  return `Took ${formatNaira(rec.paidKobo)} in ${chargesWord(rec.chargeCount)}. Takes nothing now.`;
}
