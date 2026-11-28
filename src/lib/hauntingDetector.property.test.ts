import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { detectHauntings } from "./hauntingDetector";
import type { DebitRecord } from "./types";

// ── Shared arbitraries and helpers (reused by Properties 4 to 9) ────────────

/** ISO-8601 date string (YYYY-MM-DD) between 2000-01-01 and 2099-12-31. */
const isoDateArbitrary = fc
  .date({
    min: new Date("2000-01-01T00:00:00.000Z"),
    max: new Date("2099-12-31T00:00:00.000Z"),
    noInvalidDate: true,
  })
  .map((d) => d.toISOString().slice(0, 10));

/** Add whole days to an ISO date using UTC arithmetic only. */
function addUtcDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Start date for a 2-record group: 2000-01-01 to 2099-12-01, so that
 * start + 30 days is still before 2100-12-31.
 */
const startDateForPairArbitrary = fc
  .date({
    min: new Date("2000-01-01T00:00:00.000Z"),
    max: new Date("2099-12-01T00:00:00.000Z"),
    noInvalidDate: true,
  })
  .map((d) => d.toISOString().slice(0, 10));

/** Integer kobo amount. */
const amountArbitrary = fc.integer({ min: 1, max: 100_000_000 });

/** Clean, groupable merchant string. */
const merchantArbitrary = fc.stringMatching(/^[a-z][a-z ]{1,20}$/);

/** Display name, up to 60 characters. */
const displayNameArbitrary = fc.string({ maxLength: 60 });

/** A DebitRecord for a fixed merchant. */
function debitRecordFor(normalisedMerchant: string): fc.Arbitrary<DebitRecord> {
  return fc.record({
    amount: amountArbitrary,
    date: isoDateArbitrary,
    normalisedMerchant: fc.constant(normalisedMerchant),
    displayName: displayNameArbitrary,
  });
}

/** A DebitRecord for any merchant. */
const debitRecordArbitrary: fc.Arbitrary<DebitRecord> = merchantArbitrary.chain(
  debitRecordFor
);

describe("hauntingDetector properties", () => {
  // Feature: graveyard-core-logic, Property 3: Haunting detection requires at least 3 qualifying charges
  // **Validates: Requirements 3.3**
  it("Property 3: returns no hauntings when every merchant group has 1-2 records", () => {
    // Distinct merchants, each with 1 record, or 2 records that look monthly:
    // same amount, exactly 30 days apart, starting from a random date.
    const monthlyPairFor = (merchant: string): fc.Arbitrary<DebitRecord[]> =>
      fc
        .record({
          amount: amountArbitrary,
          start: startDateForPairArbitrary,
          name1: displayNameArbitrary,
          name2: displayNameArbitrary,
        })
        .map(({ amount, start, name1, name2 }) => [
          { amount, date: start, normalisedMerchant: merchant, displayName: name1 },
          {
            amount,
            date: addUtcDays(start, 30),
            normalisedMerchant: merchant,
            displayName: name2,
          },
        ]);

    const smallGroupsArbitrary = fc
      .uniqueArray(
        merchantArbitrary.chain((merchant) =>
          fc.tuple(
            fc.constant(merchant),
            fc.oneof(
              debitRecordFor(merchant).map((r) => [r]),
              monthlyPairFor(merchant)
            )
          )
        ),
        { selector: ([merchant]) => merchant, minLength: 0, maxLength: 10 }
      )
      .map((groups) => groups.flatMap(([, records]) => records));

    fc.assert(
      fc.property(smallGroupsArbitrary, isoDateArbitrary, (records, refDate) => {
        expect(detectHauntings(records, refDate)).toEqual([]);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: graveyard-core-logic, Property 4: Haunting detection is order-independent
  // **Validates: Requirements 4.1**
  it("Property 4: shuffling the input does not change the detected hauntings", () => {
    // Monthly series: 3-6 charges, same amount, 30 days apart. These produce
    // real hauntings, so the shuffle has something to disturb.
    const seriesArbitrary: fc.Arbitrary<DebitRecord[]> = fc
      .record({
        merchant: merchantArbitrary,
        amount: amountArbitrary,
        start: fc
          .date({
            min: new Date("2000-01-01T00:00:00.000Z"),
            max: new Date("2095-01-01T00:00:00.000Z"),
            noInvalidDate: true,
          })
          .map((d) => d.toISOString().slice(0, 10)),
        names: fc.array(displayNameArbitrary, { minLength: 6, maxLength: 6 }),
        count: fc.integer({ min: 3, max: 6 }),
      })
      .map(({ merchant, amount, start, names, count }) =>
        Array.from({ length: count }, (_, i) => ({
          amount,
          date: addUtcDays(start, i * 30),
          normalisedMerchant: merchant,
          displayName: names[i],
        }))
      );

    const recordsArbitrary: fc.Arbitrary<DebitRecord[]> = fc
      .tuple(
        fc.array(seriesArbitrary, { minLength: 0, maxLength: 4 }),
        fc.array(debitRecordArbitrary, { minLength: 0, maxLength: 20 })
      )
      .map(([series, noise]) => [...series.flat(), ...noise]);

    // Pair each array with a permutation of itself, drawn by fast-check so
    // that runs are reproducible from the seed.
    const withShuffleArbitrary = recordsArbitrary.chain((records) =>
      fc.tuple(
        fc.constant(records),
        fc.shuffledSubarray(records, {
          minLength: records.length,
          maxLength: records.length,
        })
      )
    );

    fc.assert(
      fc.property(withShuffleArbitrary, isoDateArbitrary, ([records, shuffled], refDate) => {
        expect(shuffled).toHaveLength(records.length);
        expect(detectHauntings(shuffled, refDate)).toEqual(
          detectHauntings(records, refDate)
        );
      }),
      { numRuns: 100 }
    );
  });

  // Feature: graveyard-core-logic, Property 5: Deduplication is idempotent
  // **Validates: Requirements 3.2**
  it("Property 5: doubling every record does not change the detected hauntings", () => {
    // Monthly series (3-6 charges, same amount, 30 days apart) produce real
    // hauntings, so doubling genuinely duplicates (merchant, amount, date)
    // triples that feed a non-empty result.
    const seriesArbitrary: fc.Arbitrary<DebitRecord[]> = fc
      .record({
        merchant: merchantArbitrary,
        amount: amountArbitrary,
        start: fc
          .date({
            min: new Date("2000-01-01T00:00:00.000Z"),
            max: new Date("2095-01-01T00:00:00.000Z"),
            noInvalidDate: true,
          })
          .map((d) => d.toISOString().slice(0, 10)),
        names: fc.array(displayNameArbitrary, { minLength: 6, maxLength: 6 }),
        count: fc.integer({ min: 3, max: 6 }),
      })
      .map(({ merchant, amount, start, names, count }) =>
        Array.from({ length: count }, (_, i) => ({
          amount,
          date: addUtcDays(start, i * 30),
          normalisedMerchant: merchant,
          displayName: names[i],
        }))
      );

    const recordsArbitrary: fc.Arbitrary<DebitRecord[]> = fc
      .tuple(
        fc.array(seriesArbitrary, { minLength: 0, maxLength: 4 }),
        fc.array(debitRecordArbitrary, { minLength: 0, maxLength: 20 })
      )
      .map(([series, noise]) => [...series.flat(), ...noise]);

    fc.assert(
      fc.property(recordsArbitrary, isoDateArbitrary, (records, refDate) => {
        const doubled = [...records, ...records];
        expect(doubled).toHaveLength(records.length * 2);
        expect(detectHauntings(doubled, refDate)).toEqual(
          detectHauntings(records, refDate)
        );
      }),
      { numRuns: 100 }
    );
  });

  // Feature: graveyard-core-logic, Property 6: Generated monthly series yields exactly one haunting
  // **Validates: Requirements 3.5**
  it("Property 6: a generated monthly series yields exactly one monthly haunting", () => {
    // 3-12 charges, one merchant, identical amount, each gap 28-31 days.
    // Start is capped at 2095 so 11 gaps of 31 days stay well before 2100.
    const monthlySeriesArbitrary: fc.Arbitrary<DebitRecord[]> = fc
      .record({
        merchant: merchantArbitrary,
        amount: fc.integer({ min: 1, max: 100_000_000 }),
        start: fc
          .date({
            min: new Date("2000-01-01T00:00:00.000Z"),
            max: new Date("2095-01-01T00:00:00.000Z"),
            noInvalidDate: true,
          })
          .map((d) => d.toISOString().slice(0, 10)),
        count: fc.integer({ min: 3, max: 12 }),
        gaps: fc.array(fc.integer({ min: 28, max: 31 }), {
          minLength: 11,
          maxLength: 11,
        }),
        names: fc.array(displayNameArbitrary, { minLength: 12, maxLength: 12 }),
      })
      .map(({ merchant, amount, start, count, gaps, names }) => {
        const records: DebitRecord[] = [];
        let date = start;
        for (let i = 0; i < count; i++) {
          if (i > 0) date = addUtcDays(date, gaps[i - 1]);
          records.push({
            amount,
            date,
            normalisedMerchant: merchant,
            displayName: names[i],
          });
        }
        return records;
      });

    fc.assert(
      fc.property(monthlySeriesArbitrary, isoDateArbitrary, (records, refDate) => {
        const result = detectHauntings(records, refDate);
        expect(result).toHaveLength(1);
        expect(result[0].interval).toBe("monthly");
      }),
      { numRuns: 100 }
    );
  });

  // Feature: graveyard-core-logic, Property 7: Output is sorted correctly
  // **Validates: Requirements 4.2**
  it("Property 7: output is sorted by estimatedMonthlyCost descending, then id ascending", () => {
    // Several series, each for a distinct merchant, with a mix of intervals.
    // Amounts come from a small shared pool half the time so that different
    // merchants tie on estimatedMonthlyCost and the id tie-break is exercised.
    const seriesAmountArbitrary = fc.oneof(
      fc.constantFrom(100_000, 250_000, 500_000),
      amountArbitrary
    );

    const seriesArbitrary = (merchant: string): fc.Arbitrary<DebitRecord[]> =>
      fc
        .record({
          amount: seriesAmountArbitrary,
          gap: fc.constantFrom(7, 30, 365),
          start: fc
            .date({
              min: new Date("2000-01-01T00:00:00.000Z"),
              max: new Date("2090-01-01T00:00:00.000Z"),
              noInvalidDate: true,
            })
            .map((d) => d.toISOString().slice(0, 10)),
          count: fc.integer({ min: 3, max: 5 }),
        })
        .map(({ amount, gap, start, count }) =>
          Array.from({ length: count }, (_, i) => ({
            amount,
            date: addUtcDays(start, i * gap),
            normalisedMerchant: merchant,
            displayName: merchant,
          }))
        );

    const recordsArbitrary: fc.Arbitrary<{ seriesCount: number; records: DebitRecord[] }> =
      fc
        .tuple(
          fc.uniqueArray(
            merchantArbitrary.chain((merchant) =>
              fc.tuple(fc.constant(merchant), seriesArbitrary(merchant))
            ),
            { selector: ([merchant]) => merchant, minLength: 2, maxLength: 8 }
          ),
          fc.array(debitRecordArbitrary, { minLength: 0, maxLength: 10 })
        )
        .map(([series, noise]) => ({
          seriesCount: series.length,
          records: [
            ...series.flatMap(([, recs]) => recs),
            // Keep noise off the series merchants so each series stays intact.
            ...noise.filter(
              (n) => !series.some(([merchant]) => merchant === n.normalisedMerchant)
            ),
          ],
        }));

    fc.assert(
      fc.property(recordsArbitrary, isoDateArbitrary, ({ seriesCount, records }, refDate) => {
        const result = detectHauntings(records, refDate);
        // Not vacuous: every generated series is detected as a haunting.
        expect(result.length).toBeGreaterThanOrEqual(seriesCount);
        for (let i = 0; i + 1 < result.length; i++) {
          const a = result[i];
          const b = result[i + 1];
          expect(
            a.estimatedMonthlyCost > b.estimatedMonthlyCost ||
              (a.estimatedMonthlyCost === b.estimatedMonthlyCost && a.id <= b.id)
          ).toBe(true);
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: graveyard-core-logic, Property 8: chargeCount equals sourceCharges.length
  // **Validates: Requirements 3.15, 3.16**
  it("Property 8: every haunting has chargeCount equal to the distinct (date, amount) pairs of its merchant in the input", () => {
    // 1-5 series (weekly, monthly or yearly) for distinct merchants, each with
    // 1-3 same-merchant outlier charges (amount = integer multiplier >= 3 times
    // the series amount, so outside the +/-10% tolerance) on dates distinct
    // from the series dates and from each other. Plus noise records on other
    // merchants. The number of outliers is capped at count - 1 so the outliers
    // cannot pull the initial median away from the series amount.
    const seriesArbitrary = (merchant: string): fc.Arbitrary<DebitRecord[]> =>
      fc
        .record({
          amount: amountArbitrary,
          gap: fc.constantFrom(7, 30, 365),
          start: fc
            .date({
              min: new Date("2000-01-01T00:00:00.000Z"),
              max: new Date("2090-01-01T00:00:00.000Z"),
              noInvalidDate: true,
            })
            .map((d) => d.toISOString().slice(0, 10)),
          count: fc.integer({ min: 3, max: 6 }),
          outlierCount: fc.integer({ min: 1, max: 3 }),
          outlierOffsets: fc.array(fc.integer({ min: 1, max: 2000 }), {
            minLength: 3,
            maxLength: 3,
          }),
          outlierMultipliers: fc.array(fc.integer({ min: 3, max: 10 }), {
            minLength: 3,
            maxLength: 3,
          }),
        })
        .map(
          ({
            amount,
            gap,
            start,
            count,
            outlierCount,
            outlierOffsets,
            outlierMultipliers,
          }) => {
            const usedOffsets = new Set<number>();
            const series: DebitRecord[] = [];
            for (let i = 0; i < count; i++) {
              usedOffsets.add(i * gap);
              series.push({
                amount,
                date: addUtcDays(start, i * gap),
                normalisedMerchant: merchant,
                displayName: merchant,
              });
            }
            const outliers: DebitRecord[] = [];
            const outliersToAdd = Math.min(outlierCount, count - 1);
            for (let j = 0; j < outliersToAdd; j++) {
              let offset = outlierOffsets[j];
              while (usedOffsets.has(offset)) offset++;
              usedOffsets.add(offset);
              outliers.push({
                amount: outlierMultipliers[j] * amount,
                date: addUtcDays(start, offset),
                normalisedMerchant: merchant,
                displayName: merchant,
              });
            }
            return [...series, ...outliers];
          }
        );

    const recordsArbitrary: fc.Arbitrary<{ seriesCount: number; records: DebitRecord[] }> =
      fc
        .tuple(
          fc.uniqueArray(
            merchantArbitrary.chain((merchant) =>
              fc.tuple(fc.constant(merchant), seriesArbitrary(merchant))
            ),
            { selector: ([merchant]) => merchant, minLength: 1, maxLength: 5 }
          ),
          fc.array(debitRecordArbitrary, { minLength: 0, maxLength: 20 })
        )
        .map(([series, noise]) => ({
          seriesCount: series.length,
          records: [
            ...series.flatMap(([, recs]) => recs),
            // Keep noise off the series merchants so each series stays intact.
            ...noise.filter(
              (n) => !series.some(([merchant]) => merchant === n.normalisedMerchant)
            ),
          ],
        }));

    fc.assert(
      fc.property(recordsArbitrary, isoDateArbitrary, ({ seriesCount, records }, refDate) => {
        const result = detectHauntings(records, refDate);
        // Not vacuous: every generated series is detected as a haunting.
        expect(result.length).toBeGreaterThanOrEqual(seriesCount);
        expect(result.length).toBeGreaterThan(0);
        for (const haunting of result) {
          // Expected count computed independently from the input records.
          const pairs = new Set<string>();
          for (const record of records) {
            if (record.normalisedMerchant === haunting.normalisedMerchant) {
              pairs.add(`${record.date}|${record.amount}`);
            }
          }
          expect(haunting.chargeCount).toBe(pairs.size);
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: graveyard-core-logic, Property 9: Every haunting has at least 3 charges within tolerance
  // **Validates: Requirements 3.3, 3.8**
  it("Property 9: every haunting has at least 3 sourceCharges within 10 percent of typicalAmount", () => {
    // 1-5 series (weekly, monthly or yearly) for distinct merchants, each with
    // same-merchant outlier charges (integer multiplier >= 3 of the series
    // amount, so far outside the +/-10% tolerance) on distinct dates. Outliers
    // are capped at count - 1 so they cannot move the median off the series
    // amount. Plus noise records on other merchants.
    const seriesArbitrary = (merchant: string): fc.Arbitrary<DebitRecord[]> =>
      fc
        .record({
          amount: amountArbitrary,
          gap: fc.constantFrom(7, 30, 365),
          start: fc
            .date({
              min: new Date("2000-01-01T00:00:00.000Z"),
              max: new Date("2090-01-01T00:00:00.000Z"),
              noInvalidDate: true,
            })
            .map((d) => d.toISOString().slice(0, 10)),
          count: fc.integer({ min: 3, max: 6 }),
          outlierCount: fc.integer({ min: 0, max: 3 }),
          outlierOffsets: fc.array(fc.integer({ min: 1, max: 2000 }), {
            minLength: 3,
            maxLength: 3,
          }),
          outlierMultipliers: fc.array(fc.integer({ min: 3, max: 10 }), {
            minLength: 3,
            maxLength: 3,
          }),
        })
        .map(
          ({
            amount,
            gap,
            start,
            count,
            outlierCount,
            outlierOffsets,
            outlierMultipliers,
          }) => {
            const usedOffsets = new Set<number>();
            const records: DebitRecord[] = [];
            for (let i = 0; i < count; i++) {
              usedOffsets.add(i * gap);
              records.push({
                amount,
                date: addUtcDays(start, i * gap),
                normalisedMerchant: merchant,
                displayName: merchant,
              });
            }
            const outliersToAdd = Math.min(outlierCount, count - 1);
            for (let j = 0; j < outliersToAdd; j++) {
              let offset = outlierOffsets[j];
              while (usedOffsets.has(offset)) offset++;
              usedOffsets.add(offset);
              records.push({
                amount: outlierMultipliers[j] * amount,
                date: addUtcDays(start, offset),
                normalisedMerchant: merchant,
                displayName: merchant,
              });
            }
            return records;
          }
        );

    const recordsArbitrary: fc.Arbitrary<{ seriesCount: number; records: DebitRecord[] }> =
      fc
        .tuple(
          fc.uniqueArray(
            merchantArbitrary.chain((merchant) =>
              fc.tuple(fc.constant(merchant), seriesArbitrary(merchant))
            ),
            { selector: ([merchant]) => merchant, minLength: 1, maxLength: 5 }
          ),
          fc.array(debitRecordArbitrary, { minLength: 0, maxLength: 20 })
        )
        .map(([series, noise]) => ({
          seriesCount: series.length,
          records: [
            ...series.flatMap(([, recs]) => recs),
            // Keep noise off the series merchants so each series stays intact.
            ...noise.filter(
              (n) => !series.some(([merchant]) => merchant === n.normalisedMerchant)
            ),
          ],
        }));

    fc.assert(
      fc.property(recordsArbitrary, isoDateArbitrary, ({ seriesCount, records }, refDate) => {
        const result = detectHauntings(records, refDate);
        // Not vacuous: every generated series is detected as a haunting.
        expect(result.length).toBeGreaterThanOrEqual(seriesCount);
        for (const haunting of result) {
          const typical = haunting.typicalAmount;
          let within = 0;
          for (const charge of haunting.sourceCharges) {
            // |amount - typical| <= 10% of typical, in integer kobo.
            const diff = charge.amount - typical;
            const absDiff = diff < 0 ? -diff : diff;
            if (absDiff * 10 <= typical) within++;
          }
          expect(within).toBeGreaterThanOrEqual(3);
        }
      }),
      { numRuns: 100 }
    );
  });
});
