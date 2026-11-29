import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { addDays } from "./dates";
import { parseStored, serialise } from "./storage";
import type { ExorcisedRecord, StoredState } from "./types";

// 2000-01-01 plus up to 36524 days is 2100-01-01.
const isoDate = fc
  .integer({ min: 0, max: 36_500 })
  .map((n) => addDays("2000-01-01", n));

const kobo = fc.integer({ min: 0, max: Number.MAX_SAFE_INTEGER });

const recordId = fc
  .string({ minLength: 1, maxLength: 12 })
  .filter((s) => s !== "__proto__");

const exorcisedRecord = (id: string): fc.Arbitrary<ExorcisedRecord> =>
  fc.record({
    id: fc.constant(id),
    displayName: fc.string({ maxLength: 20 }),
    exorcisedOn: isoDate,
    monthlyKobo: kobo,
    paidKobo: kobo,
    chargeCount: kobo,
  });

const validState: fc.Arbitrary<StoredState> = fc
  .uniqueArray(recordId, { minLength: 2, maxLength: 6 })
  .chain((ids) =>
    fc.tuple(...ids.map(exorcisedRecord)).chain((records) =>
      fc.string({ maxLength: 200 }).map((alertsText) => {
        const exorcised: Record<string, ExorcisedRecord> = {};
        for (const r of records) exorcised[r.id] = r;
        return { version: 1 as const, alertsText, exorcised };
      }),
    ),
  );

describe("Property 5: storage round trip", () => {
  /** **Validates: Requirements 9.1, 9.3** */
  it("parseStored(serialise(s)) equals s for any valid state", () => {
    fc.assert(
      fc.property(validState, (s) => {
        expect(parseStored(serialise(s))).toEqual(s);
      }),
    );
  });

  /** **Validates: Requirements 9.3** */
  it("never throws on arbitrary strings and only returns a state that re-parses to itself", () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const result = parseStored(raw);
        if (result !== null) {
          expect(parseStored(serialise(result))).toEqual(result);
        }
      }),
    );
  });

  /** **Validates: Requirements 9.3** */
  it("never throws on arbitrary JSON values", () => {
    fc.assert(
      fc.property(fc.json(), (raw) => {
        expect(() => parseStored(raw)).not.toThrow();
      }),
    );
  });

  /** **Validates: Requirements 9.3** */
  it("rejects a valid state corrupted in a targeted way", () => {
    const badDate = fc.constantFrom(
      "2023-02-30",
      "2023-13-01",
      "2023-00-10",
      "2023-04-31",
      "2023-1-1",
      "not-a-date",
      "",
    );
    const corruption = fc.oneof(
      badDate.map((d) => ({ kind: "date" as const, value: d })),
      fc.constant({ kind: "id" as const, value: "x" }),
      fc.integer({ min: 1, max: 1_000_000 }).map((n) => ({ kind: "negative" as const, value: -n })),
      fc.integer({ min: 0, max: 1_000_000 }).map((n) => ({ kind: "float" as const, value: n + 0.5 })),
    );
    const field = fc.constantFrom("monthlyKobo", "paidKobo", "chargeCount");

    fc.assert(
      fc.property(validState, fc.nat(), corruption, field, (s, pick, c, f) => {
        const ids = Object.keys(s.exorcised);
        const target = ids[pick % ids.length];
        const rec: Record<string, unknown> = { ...s.exorcised[target] };
        if (c.kind === "date") rec.exorcisedOn = c.value;
        else if (c.kind === "id") rec.id = target + c.value;
        else rec[f] = c.value;
        const bad = { ...s, exorcised: { ...s.exorcised, [target]: rec } };
        expect(parseStored(JSON.stringify(bad))).toBeNull();
      }),
    );
  });
});
