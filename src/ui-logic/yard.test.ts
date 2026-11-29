import { describe, it, expect } from "vitest";
import type { Haunting, Interval, HauntingStatus } from "../lib/types";
import type { ExorcisedRecord, StoredState } from "./types";
import {
  applyExorcise,
  buildYard,
  classify,
  isOutsideTolerance,
  makeExorcisedRecord,
  stoneHeight,
  undoExorcise,
} from "./yard";

function makeHaunting(
  id: string,
  opts: {
    monthly?: number;
    status?: HauntingStatus;
    lastChargeDate?: string;
    charges?: { amount: number; date: string }[];
    interval?: Interval;
  } = {},
): Haunting {
  const charges = opts.charges ?? [
    { amount: 100_000, date: "2025-01-10" },
    { amount: 100_000, date: "2025-02-10" },
    { amount: 100_000, date: "2025-03-10" },
  ];
  return {
    id,
    normalisedMerchant: id,
    displayName: id.toUpperCase(),
    typicalAmount: 100_000,
    interval: opts.interval ?? "monthly",
    lastChargeDate: opts.lastChargeDate ?? "2025-03-10",
    nextExpectedDate: "2025-04-10",
    estimatedMonthlyCost: opts.monthly ?? 100_000,
    chargeCount: charges.length,
    sourceCharges: charges.map((c) => ({
      amount: c.amount,
      date: c.date,
      normalisedMerchant: id,
      displayName: id.toUpperCase(),
    })),
    status: opts.status ?? "active",
  };
}

function emptyState(): StoredState {
  return { version: 1, alertsText: "some alerts", exorcised: {} };
}

describe("isOutsideTolerance", () => {
  it("treats exactly 10% above and below as inside", () => {
    expect(isOutsideTolerance(110_000, 100_000)).toBe(false);
    expect(isOutsideTolerance(90_000, 100_000)).toBe(false);
  });

  it("treats one kobo beyond 10% as outside", () => {
    expect(isOutsideTolerance(110_001, 100_000)).toBe(true);
    expect(isOutsideTolerance(89_999, 100_000)).toBe(true);
  });

  it("treats the typical amount itself as inside", () => {
    expect(isOutsideTolerance(100_000, 100_000)).toBe(false);
  });
});

describe("stoneHeight", () => {
  it("is 232 at zero and 402 at the maximum", () => {
    expect(stoneHeight(0, 500_000)).toBe(232);
    expect(stoneHeight(500_000, 500_000)).toBe(402);
  });

  it("is 317 at half the maximum", () => {
    expect(stoneHeight(250_000, 500_000)).toBe(317);
  });

  it("falls back to 232 when the maximum is zero", () => {
    expect(stoneHeight(0, 0)).toBe(232);
  });
});

describe("buildYard", () => {
  it("returns zeros for empty input", () => {
    const view = buildYard([], {});
    expect(view.stones).toEqual([]);
    expect(view.buried).toEqual([]);
    expect(view.totals).toEqual({
      monthlyKobo: 0,
      yearlyKobo: 0,
      activeCount: 0,
      lapsedCount: 0,
      risenCount: 0,
    });
    expect(view.buriedTotals).toEqual({ monthlyKobo: 0, paidKobo: 0, yearlyKobo: 0 });
  });

  it("excludes lapsed stones from the total but still draws them", () => {
    const hs = [
      makeHaunting("a", { monthly: 100_000 }),
      makeHaunting("b", { monthly: 300_000, status: "lapsed" }),
    ];
    const view = buildYard(hs, {});
    expect(view.stones).toHaveLength(2);
    expect(view.totals.monthlyKobo).toBe(100_000);
    expect(view.totals.yearlyKobo).toBe(1_200_000);
    expect(view.totals.activeCount).toBe(1);
    expect(view.totals.lapsedCount).toBe(1);
  });

  it("includes risen stones in the total and gives them an exorcisedOn", () => {
    const h = makeHaunting("a", { monthly: 200_000, lastChargeDate: "2025-03-10" });
    const rec: ExorcisedRecord = {
      id: "a",
      displayName: "A",
      exorcisedOn: "2025-03-01",
      monthlyKobo: 200_000,
      paidKobo: 0,
      chargeCount: 0,
    };
    const view = buildYard([h], { a: rec });
    expect(view.stones).toHaveLength(1);
    expect(view.stones[0].state).toBe("risen");
    expect(view.stones[0].exorcisedOn).toBe("2025-03-01");
    expect(view.totals.monthlyKobo).toBe(200_000);
    expect(view.totals.risenCount).toBe(1);
    expect(view.totals.activeCount).toBe(1);
    expect(view.buried).toEqual([]);
  });

  it("buries a haunting whose last charge is on the exorcise day", () => {
    const h = makeHaunting("a", { lastChargeDate: "2025-03-10" });
    const rec = makeExorcisedRecord(h, "2025-03-10");
    expect(classify(h, rec)).toBe("buried");
    const view = buildYard([h], { a: rec });
    expect(view.stones).toEqual([]);
    expect(view.buried).toEqual([rec]);
  });

  it("scales heights against the largest drawn stone only", () => {
    const hs = [
      makeHaunting("small", { monthly: 100_000 }),
      makeHaunting("big", { monthly: 400_000, status: "lapsed" }),
      makeHaunting("gone", { monthly: 9_000_000 }),
    ];
    const rec = makeExorcisedRecord(hs[2], "2025-03-10");
    const view = buildYard(hs, { gone: rec });
    expect(view.stones.map((s) => s.heightPx)).toEqual([275, 402]);
  });

  it("keeps stored records for hauntings no longer detected as buried", () => {
    const rec: ExorcisedRecord = {
      id: "old",
      displayName: "OLD",
      exorcisedOn: "2024-01-01",
      monthlyKobo: 50_000,
      paidKobo: 600_000,
      chargeCount: 12,
    };
    const view = buildYard([], { old: rec });
    expect(view.buried).toEqual([rec]);
    expect(view.buriedTotals).toEqual({
      monthlyKobo: 50_000,
      paidKobo: 600_000,
      yearlyKobo: 600_000,
    });
  });
});

describe("makeExorcisedRecord", () => {
  it("sums charges up to and including the reference date", () => {
    const h = makeHaunting("a", {
      monthly: 120_000,
      charges: [
        { amount: 100_000, date: "2025-01-10" },
        { amount: 110_000, date: "2025-02-10" },
        { amount: 120_000, date: "2025-03-10" },
      ],
    });
    expect(makeExorcisedRecord(h, "2025-02-10")).toEqual({
      id: "a",
      displayName: "A",
      exorcisedOn: "2025-02-10",
      monthlyKobo: 120_000,
      paidKobo: 210_000,
      chargeCount: 2,
    });
  });

  it("counts every charge when the reference date is later", () => {
    const h = makeHaunting("a");
    const rec = makeExorcisedRecord(h, "2026-01-01");
    expect(rec.paidKobo).toBe(300_000);
    expect(rec.chargeCount).toBe(3);
  });

  it("counts nothing when all charges are after the reference date", () => {
    const rec = makeExorcisedRecord(makeHaunting("a"), "2024-12-31");
    expect(rec.paidKobo).toBe(0);
    expect(rec.chargeCount).toBe(0);
  });

  it("does not mutate the haunting", () => {
    const h = makeHaunting("a");
    const copy = structuredClone(h);
    makeExorcisedRecord(h, "2025-02-10");
    expect(h).toEqual(copy);
  });
});

describe("applyExorcise and undoExorcise", () => {
  it("applyExorcise adds a record dated today", () => {
    const h = makeHaunting("a");
    const next = applyExorcise(emptyState(), h, "2025-05-01");
    expect(next.exorcised.a).toEqual(makeExorcisedRecord(h, "2025-05-01"));
    expect(next.alertsText).toBe("some alerts");
  });

  it("undo restores the previous state exactly after a first exorcise", () => {
    const h = makeHaunting("a");
    const previous = emptyState();
    const next = applyExorcise(previous, h, "2025-05-01");
    expect(undoExorcise(next, previous)).toEqual(previous);
  });

  it("undo after a re-exorcise restores the earlier exorcise date", () => {
    const h = makeHaunting("a", { lastChargeDate: "2025-03-10" });
    const first = applyExorcise(emptyState(), h, "2025-03-01");
    const second = applyExorcise(first, h, "2025-06-01");
    expect(second.exorcised.a.exorcisedOn).toBe("2025-06-01");
    const undone = undoExorcise(second, first);
    expect(undone.exorcised.a.exorcisedOn).toBe("2025-03-01");
    expect(undone).toEqual(first);
  });

  it("undo keeps other records and the current alert text", () => {
    const a = makeHaunting("a");
    const b = makeHaunting("b");
    const withA = applyExorcise(emptyState(), a, "2025-05-01");
    const withAB = applyExorcise(withA, b, "2025-05-02");
    const edited: StoredState = { ...withAB, alertsText: "edited" };
    const undone = undoExorcise(edited, withA);
    expect(undone.alertsText).toBe("edited");
    expect(Object.keys(undone.exorcised)).toEqual(["a"]);
  });

  it("applyExorcise does not mutate its arguments", () => {
    const h = makeHaunting("a");
    const first = applyExorcise(emptyState(), h, "2025-03-01");
    const stateCopy = structuredClone(first);
    const hCopy = structuredClone(h);
    applyExorcise(first, h, "2025-06-01");
    expect(first).toEqual(stateCopy);
    expect(h).toEqual(hCopy);
  });

  it("undoExorcise does not mutate its arguments", () => {
    const h = makeHaunting("a");
    const previous = applyExorcise(emptyState(), h, "2025-03-01");
    const current = applyExorcise(previous, h, "2025-06-01");
    const previousCopy = structuredClone(previous);
    const currentCopy = structuredClone(current);
    undoExorcise(current, previous);
    expect(previous).toEqual(previousCopy);
    expect(current).toEqual(currentCopy);
  });
});
