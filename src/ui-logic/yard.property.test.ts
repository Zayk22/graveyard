import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { DebitRecord, Haunting, Interval } from "../lib/types";
import type { ExorcisedRecord } from "./types";
import { addDays } from "./dates";
import { buildYard, classify, isOutsideTolerance, stoneHeight } from "./yard";

// Days from 2000-01-01. 36000 days is about 98.6 years, so dates stay inside 2000 to 2100
// even after the small day offsets applied below.
const BASE = "2000-01-01";
const dayOffsetArb = fc.integer({ min: 100, max: 36_000 });

const intervalArb: fc.Arbitrary<Interval> = fc.constantFrom("weekly", "monthly", "yearly");

/** Integer kobo, spread over several magnitudes so stones differ in cost. */
const koboArb = fc.oneof(
  fc.integer({ min: 1, max: 1_000 }),
  fc.integer({ min: 1_000, max: 1_000_000 }),
  fc.integer({ min: 1_000_000, max: 100_000_000 }),
);

interface HauntingSpec {
  monthly: number;
  lapsed: boolean;
  lastOffset: number;
  chargeAmounts: number[];
  interval: Interval;
  /** null: no record. Otherwise exorcisedOn = lastChargeDate + delta days. */
  recordDelta: number | null;
  recordMonthly: number;
}

/**
 * Delta is chosen so that every branch is common: strictly before the last charge
 * (exorcisedOn earlier, so risen is not it; see below), equal, and strictly after.
 * exorcisedOn = lastChargeDate + delta, so delta < 0 means the last charge is later
 * than the exorcise date (risen), delta >= 0 means buried.
 */
const recordDeltaArb: fc.Arbitrary<number | null> = fc.oneof(
  { weight: 2, arbitrary: fc.constant(null) },
  { weight: 2, arbitrary: fc.integer({ min: -40, max: -1 }) },
  { weight: 1, arbitrary: fc.constant(0) },
  { weight: 2, arbitrary: fc.integer({ min: 1, max: 40 }) },
);

const hauntingSpecArb: fc.Arbitrary<HauntingSpec> = fc.record({
  monthly: koboArb,
  lapsed: fc.boolean(),
  lastOffset: dayOffsetArb,
  chargeAmounts: fc.array(koboArb, { minLength: 1, maxLength: 5 }),
  interval: intervalArb,
  recordDelta: recordDeltaArb,
  recordMonthly: koboArb,
});

function buildHaunting(spec: HauntingSpec, index: number): Haunting {
  const id = `merchant${index}-${spec.interval}`;
  const lastChargeDate = addDays(BASE, spec.lastOffset);
  const sourceCharges: DebitRecord[] = spec.chargeAmounts.map((amount, i) => ({
    amount,
    // Charges step back 30 days at a time from the last charge.
    date: addDays(lastChargeDate, -30 * (spec.chargeAmounts.length - 1 - i)),
    normalisedMerchant: `merchant${index}`,
    displayName: `Merchant ${index}`,
  }));
  return {
    id,
    normalisedMerchant: `merchant${index}`,
    displayName: `Merchant ${index}`,
    typicalAmount: spec.chargeAmounts[0],
    interval: spec.interval,
    lastChargeDate,
    nextExpectedDate: addDays(lastChargeDate, 30),
    estimatedMonthlyCost: spec.monthly,
    chargeCount: sourceCharges.length,
    sourceCharges,
    status: spec.lapsed ? "lapsed" : "active",
  };
}

interface Scenario {
  hauntings: Haunting[];
  exorcised: Record<string, ExorcisedRecord>;
  /** Ids of records that have no matching detected haunting. */
  orphanIds: string[];
}

const scenarioArb: fc.Arbitrary<Scenario> = fc
  .record({
    specs: fc.array(hauntingSpecArb, { minLength: 0, maxLength: 8 }),
    orphans: fc.array(
      fc.record({ monthly: koboArb, paid: koboArb, offset: dayOffsetArb }),
      { maxLength: 3 },
    ),
  })
  .map(({ specs, orphans }) => {
    const hauntings = specs.map(buildHaunting);
    const exorcised: Record<string, ExorcisedRecord> = {};
    specs.forEach((spec, i) => {
      if (spec.recordDelta === null) return;
      const h = hauntings[i];
      exorcised[h.id] = {
        id: h.id,
        displayName: h.displayName,
        exorcisedOn: addDays(h.lastChargeDate, spec.recordDelta),
        monthlyKobo: spec.recordMonthly,
        paidKobo: 0,
        chargeCount: 0,
      };
    });
    const orphanIds: string[] = [];
    orphans.forEach((o, i) => {
      const id = `orphan${i}-monthly`;
      orphanIds.push(id);
      exorcised[id] = {
        id,
        displayName: `Orphan ${i}`,
        exorcisedOn: addDays(BASE, o.offset),
        monthlyKobo: o.monthly,
        paidKobo: o.paid,
        chargeCount: 1,
      };
    });
    return { hauntings, exorcised, orphanIds };
  });

describe("yard generator sanity", () => {
  it("yields active, lapsed, risen, buried, orphan and out-of-tolerance cases", () => {
    const samples = fc.sample(scenarioArb, { numRuns: 300, seed: 42 });
    const seen = { active: 0, lapsed: 0, risen: 0, buried: 0, orphan: 0 };
    const costs = new Set<number>();
    for (const s of samples) {
      for (const h of s.hauntings) {
        const rec = s.exorcised[h.id];
        seen[classify(h, rec)] += 1;
        costs.add(h.estimatedMonthlyCost);
      }
      seen.orphan += s.orphanIds.length;
    }
    expect(seen.active).toBeGreaterThan(0);
    expect(seen.lapsed).toBeGreaterThan(0);
    expect(seen.risen).toBeGreaterThan(0);
    expect(seen.buried).toBeGreaterThan(0);
    expect(seen.orphan).toBeGreaterThan(0);
    expect(costs.size).toBeGreaterThan(50);
  });

  it("builds amounts just inside and just outside the 10 percent boundary", () => {
    const typicalArb = fc.integer({ min: 10, max: 100_000_000 });
    const checked = fc.sample(typicalArb, { numRuns: 100, seed: 7 });
    for (const t of checked) {
      const lowEdge = Math.ceil((t * 9) / 10);
      const highEdge = Math.floor((t * 11) / 10);
      expect(isOutsideTolerance(lowEdge, t)).toBe(false);
      expect(isOutsideTolerance(highEdge, t)).toBe(false);
      expect(isOutsideTolerance(lowEdge - 1, t)).toBe(true);
      expect(isOutsideTolerance(highEdge + 1, t)).toBe(true);
    }
  });
});

describe("yard properties", () => {
  // Feature: graveyard-ui, Property 1: Yearly invariant
  it("Property 1: yearly equals monthly times twelve for drawn and buried totals", () => {
    /** **Validates: Requirements 2.2, 6.3** */
    fc.assert(
      fc.property(scenarioArb, ({ hauntings, exorcised }) => {
        const view = buildYard(hauntings, exorcised);
        expect(view.totals.yearlyKobo).toBe(view.totals.monthlyKobo * 12);
        expect(view.buriedTotals.yearlyKobo).toBe(view.buriedTotals.monthlyKobo * 12);
        expect(Number.isInteger(view.totals.yearlyKobo)).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: graveyard-ui, Property 2: Monthly total is exact
  it("Property 2: monthly total sums active and risen only", () => {
    /** **Validates: Requirements 2.1** */
    fc.assert(
      fc.property(scenarioArb, ({ hauntings, exorcised }) => {
        const view = buildYard(hauntings, exorcised);
        let expected = 0;
        let lapsed = 0;
        for (const h of hauntings) {
          const state = classify(h, exorcised[h.id]);
          if (state === "active" || state === "risen") expected += h.estimatedMonthlyCost;
          if (state === "lapsed") lapsed += 1;
        }
        expect(view.totals.monthlyKobo).toBe(expected);
        expect(view.totals.lapsedCount).toBe(lapsed);
        // No lapsed or buried stone contributes: drawn lapsed stones have state lapsed.
        const drawnSum = view.stones
          .filter((s) => s.state !== "lapsed")
          .reduce((sum, s) => sum + s.haunting.estimatedMonthlyCost, 0);
        expect(view.totals.monthlyKobo).toBe(drawnSum);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: graveyard-ui, Property 3: Classification partition
  it("Property 3: every haunting lands in exactly one of active, lapsed, risen, buried", () => {
    /** **Validates: Requirements 7.1, 7.4** */
    fc.assert(
      fc.property(scenarioArb, ({ hauntings, exorcised, orphanIds }) => {
        const view = buildYard(hauntings, exorcised);
        const stoneById = new Map(view.stones.map((s) => [s.haunting.id, s]));
        const buriedIds = new Set(view.buried.map((r) => r.id));

        for (const h of hauntings) {
          const rec = exorcised[h.id];
          const state = classify(h, rec);
          const inYard = stoneById.has(h.id);
          const inGraveyard = buriedIds.has(h.id);
          // Exactly one place.
          expect(inYard !== inGraveyard).toBe(true);

          if (rec === undefined) {
            expect(state).toBe(h.status === "lapsed" ? "lapsed" : "active");
          } else if (h.lastChargeDate <= rec.exorcisedOn) {
            expect(state).toBe("buried");
          } else {
            expect(state).toBe("risen");
          }

          if (state === "buried") {
            expect(inGraveyard).toBe(true);
          } else {
            expect(stoneById.get(h.id)?.state).toBe(state);
          }
        }

        // Orphan records are always buried, and nothing else is.
        for (const id of orphanIds) expect(buriedIds.has(id)).toBe(true);
        expect(view.stones.length + view.buried.length).toBe(
          hauntings.length + orphanIds.length,
        );
      }),
      { numRuns: 200 },
    );
  });

  // Feature: graveyard-ui, Property 10: Stone height is bounded
  it("Property 10: stone height is an integer from 232 to 402", () => {
    /** **Validates: Requirements 3.3** */
    const pairArb = fc
      .integer({ min: 1, max: 1_000_000_000 })
      .chain((max) =>
        fc.record({
          max: fc.constant(max),
          monthly: fc.oneof(
            fc.integer({ min: 0, max }),
            fc.constantFrom(0, 1, max, max - 1, Math.floor(max / 2)),
          ),
        }),
      );
    fc.assert(
      fc.property(pairArb, ({ max, monthly }) => {
        const h = stoneHeight(monthly, max);
        expect(Number.isInteger(h)).toBe(true);
        expect(h).toBeGreaterThanOrEqual(232);
        expect(h).toBeLessThanOrEqual(402);
      }),
      { numRuns: 300 },
    );
  });

  it("Property 10 (extension): drawn stone heights stay bounded and the largest is 402", () => {
    /** **Validates: Requirements 3.3** */
    fc.assert(
      fc.property(scenarioArb, ({ hauntings, exorcised }) => {
        const view = buildYard(hauntings, exorcised);
        for (const s of view.stones) {
          expect(s.heightPx).toBeGreaterThanOrEqual(232);
          expect(s.heightPx).toBeLessThanOrEqual(402);
        }
        if (view.stones.length > 0) {
          const maxCost = Math.max(...view.stones.map((s) => s.haunting.estimatedMonthlyCost));
          const tallest = view.stones.find((s) => s.haunting.estimatedMonthlyCost === maxCost);
          expect(tallest?.heightPx).toBe(402);
        }
      }),
      { numRuns: 200 },
    );
  });
});
