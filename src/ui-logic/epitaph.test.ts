import { describe, it, expect } from "vitest";
import type { Haunting } from "../lib/types";
import { epitaph, buriedEpitaph } from "./epitaph";

function make(over: Partial<Haunting> = {}): Haunting {
  return {
    id: "fablefit-gym-monthly",
    normalisedMerchant: "fablefit gym",
    displayName: "FableFit Gym",
    typicalAmount: 150000,
    interval: "monthly",
    lastChargeDate: "2026-02-01",
    nextExpectedDate: "2026-03-03",
    estimatedMonthlyCost: 150000,
    chargeCount: 3,
    sourceCharges: [
      { amount: 150000, date: "2025-12-03", normalisedMerchant: "fablefit gym", displayName: "FableFit Gym" },
      { amount: 150000, date: "2026-01-02", normalisedMerchant: "fablefit gym", displayName: "FableFit Gym" },
      { amount: 150000, date: "2026-02-01", normalisedMerchant: "fablefit gym", displayName: "FableFit Gym" },
    ],
    status: "active",
    ...over,
  };
}

describe("epitaph", () => {
  it("active monthly", () => {
    expect(epitaph(make(), "active")).toBe(
      "Here lies NGN 4,500.00, taken by FableFit Gym in 3 charges. It is still breathing.",
    );
  });

  it("active weekly", () => {
    expect(epitaph(make({ interval: "weekly" }), "active")).toBe(
      "Here lies NGN 4,500.00, taken by FableFit Gym in 3 charges. It strikes every week.",
    );
  });

  it("active yearly", () => {
    expect(epitaph(make({ interval: "yearly" }), "active")).toBe(
      "Here lies NGN 4,500.00, taken by FableFit Gym in 3 charges. It only wakes once a year.",
    );
  });

  it("uses 1 charge for a single charge", () => {
    const h = make({ sourceCharges: [make().sourceCharges[0]] });
    expect(epitaph(h, "active")).toBe(
      "Here lies NGN 1,500.00, taken by FableFit Gym in 1 charge. It is still breathing.",
    );
  });

  it("lapsed uses nextExpectedDate", () => {
    expect(epitaph(make({ status: "lapsed" }), "lapsed")).toBe(
      "Here lies NGN 4,500.00, taken by FableFit Gym in 3 charges. Went quiet on 3 Mar. Resting, or hiding?",
    );
  });

  it("risen reports days after the exorcise", () => {
    expect(epitaph(make(), "risen", "2026-01-20")).toBe(
      "It came back. Charged again 12 days after you exorcised it.",
    );
  });

  it("risen uses 1 day for a single day", () => {
    expect(epitaph(make(), "risen", "2026-01-31")).toBe(
      "It came back. Charged again 1 day after you exorcised it.",
    );
  });

  it("buried card", () => {
    expect(
      buriedEpitaph({
        id: "x",
        displayName: "Hex Gaming Pass",
        exorcisedOn: "2026-01-01",
        monthlyKobo: 100000,
        paidKobo: 2400000,
        chargeCount: 24,
      }),
    ).toBe("Took NGN 24,000.00 in 24 charges. Takes nothing now.");
  });

  it("buried card with one charge", () => {
    expect(
      buriedEpitaph({
        id: "x",
        displayName: "CryptNote",
        exorcisedOn: "2026-01-01",
        monthlyKobo: 450000,
        paidKobo: 450000,
        chargeCount: 1,
      }),
    ).toBe("Took NGN 4,500.00 in 1 charge. Takes nothing now.");
  });
});
