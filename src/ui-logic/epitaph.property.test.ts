import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { formatNaira } from "../lib/index";
import type { DebitRecord, Haunting, Interval } from "../lib/types";
import { addDays } from "./dates";
import { epitaph } from "./epitaph";
import type { StoneState } from "./types";

const BASE = "2000-01-01";
const MAX_DAYS = 36_000;

const isoDate = fc.integer({ min: 0, max: MAX_DAYS }).map((n) => addDays(BASE, n));

const name = fc
  .stringMatching(/^[A-Za-z][A-Za-z0-9 ]{0,20}$/)
  .map((s) => s.trim())
  .filter((s) => s.length > 0);

const charge = (displayName: string): fc.Arbitrary<DebitRecord> =>
  fc.record({
    amount: fc.integer({ min: 1, max: 1_000_000_000 }),
    date: isoDate,
    normalisedMerchant: fc.constant("m"),
    displayName: fc.constant(displayName),
  });

const haunting: fc.Arbitrary<Haunting> = name.chain((displayName) =>
  fc
    .record({
      sourceCharges: fc.array(charge(displayName), { minLength: 1, maxLength: 30 }),
      interval: fc.constantFrom<Interval>("weekly", "monthly", "yearly"),
      typicalAmount: fc.integer({ min: 1, max: 1_000_000_000 }),
      nextExpectedDate: isoDate,
      lastChargeDate: isoDate,
    })
    .map((r) => ({
      id: "m-" + r.interval,
      normalisedMerchant: "m",
      displayName,
      typicalAmount: r.typicalAmount,
      interval: r.interval,
      lastChargeDate: r.lastChargeDate,
      nextExpectedDate: r.nextExpectedDate,
      estimatedMonthlyCost: r.typicalAmount,
      chargeCount: r.sourceCharges.length,
      sourceCharges: r.sourceCharges,
      status: "active" as const,
    })),
);

const state = fc.constantFrom<StoneState>("active", "lapsed", "risen");

const EMOJI = /\p{Extended_Pictographic}/u;

describe("epitaph properties", () => {
  /** **Validates: Requirements 4.2** */
  it("is deterministic, plain and truthful", () => {
    fc.assert(
      fc.property(haunting, state, isoDate, (h, s, exorcisedOn) => {
        const a = epitaph(h, s, exorcisedOn);
        const b = epitaph(h, s, exorcisedOn);
        expect(a).toBe(b);
        expect(a).not.toContain("!");
        expect(EMOJI.test(a)).toBe(false);
        expect(a).not.toMatch(/\b1 charges\b/);
        expect(a).not.toMatch(/\b1 days\b/);
      }),
      { numRuns: 200 },
    );
  });

  /** **Validates: Requirements 4.2** */
  it("active and lapsed epitaphs name the haunting, the paid total and the count", () => {
    fc.assert(
      fc.property(
        haunting,
        fc.constantFrom<StoneState>("active", "lapsed"),
        (h, s) => {
          const text = epitaph(h, s);
          const paid = formatNaira(h.sourceCharges.reduce((t, c) => t + c.amount, 0));
          const n = h.sourceCharges.length;
          expect(text).toContain(h.displayName);
          expect(text).toContain(paid);
          expect(text).toContain(n === 1 ? " in 1 charge." : ` in ${n} charges.`);
        },
      ),
      { numRuns: 200 },
    );
  });
});
