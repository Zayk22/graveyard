import { formatNaira } from "../lib/index";
import type { Haunting } from "../lib/types";
import { countWord } from "./reasons";
import type { YardView } from "./types";
import { isOutsideTolerance } from "./yard";

type Totals = YardView["totals"];

export function headline(totals: Totals): string {
  if (totals.activeCount === 0) return "Nothing is haunting you.";
  return `You are haunted for ${formatNaira(totals.monthlyKobo)} a month.`;
}

/** Null in the zero state, where the yearly line is omitted. */
export function subLine(totals: Totals): string | null {
  if (totals.activeCount === 0) return null;
  const charges =
    totals.activeCount === 1
      ? "one charge"
      : `${countWord(totals.activeCount)} charges`;
  const base = `That is ${formatNaira(totals.yearlyKobo)} a year, across ${charges}.`;
  if (totals.lapsedCount === 0) return base;
  const lapsed =
    totals.lapsedCount === 1
      ? "One has gone quiet and is not counted."
      : `${capitalise(countWord(totals.lapsedCount))} have gone quiet and are not counted.`;
  return `${base} ${lapsed}`;
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function heroCaretaker(totals: Totals): string {
  return totals.risenCount > 0
    ? "I counted them twice. One came back after you exorcised it. Pick a stone and I will show you the charges behind it."
    : "I counted them twice. Pick a stone and I will show you the charges behind it.";
}

export function unreadableLine(count: number): string {
  const lead = count === 1 ? "This one" : count === 2 ? "These two" : "These";
  const verb = count === 1 ? "it is" : "they are";
  return `${lead} gave me nothing, so ${verb} left out of the numbers above. Fix the text and paste again.`;
}

export function toastText(name: string): string {
  return `${name} is in the graveyard. Cancel it with them too.`;
}

export const FIRST_VISIT_LINE =
  "Nothing here yet. Paste a few alerts and I will see what is lurking.";

export const GRAVEYARD_EMPTY_LINE =
  "The graveyard is empty. Exorcise a charge and it sinks down here, with a record of what it cost you.";

export function exorcisePanelLine(name: string, risen: boolean): string {
  return risen
    ? `It charged you again after you exorcised it. Cancel it with ${name} first, or it will rise again.`
    : `This marks it as cancelled here. You still have to cancel it with ${name}; I cannot do that for you.`;
}

/** Stone billing line: "a month", or "a month, billed {typical} every week/year". */
export function billingLine(h: Haunting): string {
  if (h.interval === "weekly") {
    return `a month, billed ${formatNaira(h.typicalAmount)} every week`;
  }
  if (h.interval === "yearly") {
    return `a month, billed ${formatNaira(h.typicalAmount)} every year`;
  }
  return "a month";
}

/** Ledger summary: charge count, typical amount, and one sentence per out-of-tolerance charge. */
export function ledgerSummary(h: Haunting): string {
  const n = h.sourceCharges.length;
  const count = n === 1 ? "1 charge" : `${n} charges`;
  const parts = [`${count}, typically ${formatNaira(h.typicalAmount)} each.`];
  for (const c of h.sourceCharges) {
    if (isOutsideTolerance(c.amount, h.typicalAmount)) {
      parts.push("One charge was different and is left out of the pattern.");
    }
  }
  return parts.join(" ");
}
