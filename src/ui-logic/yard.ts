import type { Haunting } from "../lib/types";
import { daysBetween } from "./dates";
import type {
  ExorcisedRecord,
  StoneView,
  StoredState,
  YardView,
} from "./types";

const BASE_HEIGHT = 232;
const EXTRA_HEIGHT = 170;

/** True when `a` is a later calendar day than `b`. */
function isLater(a: string, b: string): boolean {
  return daysBetween(b, a) > 0;
}

/** True when `a` is on or before `b`. */
function isOnOrBefore(a: string, b: string): boolean {
  return daysBetween(a, b) >= 0;
}

export function classify(
  h: Haunting,
  rec: ExorcisedRecord | undefined,
): "active" | "lapsed" | "risen" | "buried" {
  if (!rec) return h.status === "lapsed" ? "lapsed" : "active";
  return isLater(h.lastChargeDate, rec.exorcisedOn) ? "risen" : "buried";
}

/** True when the amount differs from the typical amount by more than 10%. Integer math. */
export function isOutsideTolerance(
  amountKobo: number,
  typicalKobo: number,
): boolean {
  return Math.abs(amountKobo - typicalKobo) * 10 > typicalKobo;
}

/** 232 + (monthly / max) * 170, rounded half up with integer arithmetic. */
export function stoneHeight(monthlyKobo: number, maxMonthlyKobo: number): number {
  if (maxMonthlyKobo <= 0) return BASE_HEIGHT;
  const m = Math.min(Math.max(monthlyKobo, 0), maxMonthlyKobo);
  const extra = Math.floor((2 * m * EXTRA_HEIGHT + maxMonthlyKobo) / (2 * maxMonthlyKobo));
  return BASE_HEIGHT + extra;
}

export function makeExorcisedRecord(
  h: Haunting,
  referenceDate: string,
): ExorcisedRecord {
  let paidKobo = 0;
  let chargeCount = 0;
  for (const c of h.sourceCharges) {
    if (isOnOrBefore(c.date, referenceDate)) {
      paidKobo += c.amount;
      chargeCount += 1;
    }
  }
  return {
    id: h.id,
    displayName: h.displayName,
    exorcisedOn: referenceDate,
    monthlyKobo: h.estimatedMonthlyCost,
    paidKobo,
    chargeCount,
  };
}

export function buildYard(
  hauntings: Haunting[],
  exorcised: Record<string, ExorcisedRecord>,
): YardView {
  const drawn: { haunting: Haunting; state: "active" | "lapsed" | "risen"; exorcisedOn?: string }[] = [];
  const buriedById = new Map<string, ExorcisedRecord>();

  for (const h of hauntings) {
    const rec = Object.prototype.hasOwnProperty.call(exorcised, h.id)
      ? exorcised[h.id]
      : undefined;
    const state = classify(h, rec);
    if (state === "buried") {
      buriedById.set(h.id, rec as ExorcisedRecord);
    } else if (state === "risen") {
      drawn.push({ haunting: h, state, exorcisedOn: (rec as ExorcisedRecord).exorcisedOn });
    } else {
      drawn.push({ haunting: h, state });
    }
  }

  // Records whose haunting was not detected are buried from the stored snapshot.
  const detectedIds = new Set(hauntings.map((h) => h.id));
  for (const id of Object.keys(exorcised)) {
    if (!detectedIds.has(id)) buriedById.set(id, exorcised[id]);
  }

  let maxMonthly = 0;
  for (const d of drawn) {
    if (d.haunting.estimatedMonthlyCost > maxMonthly) maxMonthly = d.haunting.estimatedMonthlyCost;
  }

  const stones: StoneView[] = drawn.map((d) => {
    const view: StoneView = {
      haunting: d.haunting,
      state: d.state,
      heightPx: stoneHeight(d.haunting.estimatedMonthlyCost, maxMonthly),
    };
    if (d.exorcisedOn !== undefined) view.exorcisedOn = d.exorcisedOn;
    return view;
  });

  const buried = Array.from(buriedById.values()).sort((a, b) => {
    const diff = daysBetween(a.exorcisedOn, b.exorcisedOn);
    if (diff !== 0) return diff > 0 ? 1 : -1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  let monthlyKobo = 0;
  let activeCount = 0;
  let lapsedCount = 0;
  let risenCount = 0;
  for (const s of stones) {
    if (s.state === "lapsed") {
      lapsedCount += 1;
    } else {
      monthlyKobo += s.haunting.estimatedMonthlyCost;
      activeCount += 1;
      if (s.state === "risen") risenCount += 1;
    }
  }

  let buriedMonthly = 0;
  let buriedPaid = 0;
  for (const r of buried) {
    buriedMonthly += r.monthlyKobo;
    buriedPaid += r.paidKobo;
  }

  return {
    stones,
    buried,
    totals: {
      monthlyKobo,
      yearlyKobo: monthlyKobo * 12,
      activeCount,
      lapsedCount,
      risenCount,
    },
    buriedTotals: {
      monthlyKobo: buriedMonthly,
      paidKobo: buriedPaid,
      yearlyKobo: buriedMonthly * 12,
    },
  };
}

/** Returns a new state with the haunting exorcised today. Replaces any existing record. Does not mutate. */
export function applyExorcise(
  state: StoredState,
  h: Haunting,
  today: string,
): StoredState {
  return {
    ...state,
    exorcised: { ...state.exorcised, [h.id]: makeExorcisedRecord(h, today) },
  };
}

/** Restores the exorcised map captured before applyExorcise. Does not mutate. */
export function undoExorcise(
  state: StoredState,
  previous: StoredState,
): StoredState {
  return { ...state, exorcised: previous.exorcised };
}
