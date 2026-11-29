import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { parseAlerts, detectHauntings } from "../lib/index";
import { generateSample } from "./sampleAlerts";
import { classify, buildYard } from "./yard";

/** ISO date between 2001-01-01 and 2100-12-31 (covers leap days, century rules and year ends). */
const referenceDateArbitrary = fc
  .date({
    min: new Date("2001-01-01T00:00:00.000Z"),
    max: new Date("2100-12-31T00:00:00.000Z"),
    noInvalidDate: true,
  })
  .map((d) => d.toISOString().slice(0, 10));

const EXPECTED = [
  { id: "fablefit-gym-monthly", interval: "monthly", status: "active", chargeCount: 7 },
  { id: "neonbites-delivery-weekly", interval: "weekly", status: "active", chargeCount: 6 },
  { id: "ghostride-premium-monthly", interval: "monthly", status: "active", chargeCount: 6 },
  { id: "moonlit-tv-monthly", interval: "monthly", status: "risen", chargeCount: 8 },
  { id: "zaptunes-streaming-monthly", interval: "monthly", status: "active", chargeCount: 6 },
  { id: "oldmoon-vpn-monthly", interval: "monthly", status: "lapsed", chargeCount: 5 },
  { id: "grimvault-backup-yearly", interval: "yearly", status: "active", chargeCount: 4 },
] as const;

describe("generateSample property", () => {
  /**
   * Property 7: Sample is consistent.
   * **Validates: Requirements 11.1, 11.2, 11.3**
   */
  it("parses and detects exactly the seven hauntings, two unreadable lines and two buried cards", () => {
    fc.assert(
      fc.property(referenceDateArbitrary, (t) => {
        const { text, exorcised } = generateSample(t);
        const parsed = parseAlerts(text, t);

        // The credit alert is silently excluded by the parser; the USD alert and the
        // non-alert line are the only unreadable lines.
        expect(parsed.unparseable.map((u) => u.reason).sort()).toEqual([
          "unrecognised format",
          "unsupported currency",
        ]);

        const hauntings = detectHauntings(parsed.records, t);
        expect(hauntings.map((h) => h.id).sort()).toEqual(EXPECTED.map((e) => e.id).sort());

        for (const e of EXPECTED) {
          const h = hauntings.find((x) => x.id === e.id);
          expect(h).toBeDefined();
          if (!h) continue;
          expect(h.interval).toBe(e.interval);
          expect(h.chargeCount).toBe(e.chargeCount);
          const state = classify(h, exorcised[h.id]);
          expect(state).toBe(e.status);
        }

        const yard = buildYard(hauntings, exorcised);
        expect(yard.stones).toHaveLength(7);
        expect(yard.totals.activeCount).toBe(6); // five active plus one risen
        expect(yard.totals.lapsedCount).toBe(1);
        expect(yard.totals.risenCount).toBe(1);
        expect(yard.buried.map((b) => b.id).sort()).toEqual([
          "cryptnote-monthly",
          "hex-gaming-pass-monthly",
        ]);
      }),
      { numRuns: 200 },
    );
  });
});
