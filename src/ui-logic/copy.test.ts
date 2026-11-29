import { describe, it, expect } from "vitest";
import type { Haunting } from "../lib/types";
import {
  billingLine,
  exorcisePanelLine,
  headline,
  heroCaretaker,
  ledgerSummary,
  subLine,
  toastText,
  unreadableLine,
} from "./copy";
import type { YardView } from "./types";

type Totals = YardView["totals"];

function totals(over: Partial<Totals> = {}): Totals {
  return {
    monthlyKobo: 0,
    yearlyKobo: 0,
    activeCount: 0,
    lapsedCount: 0,
    risenCount: 0,
    ...over,
  };
}

function make(over: Partial<Haunting> = {}): Haunting {
  const charge = (amount: number, date: string) => ({
    amount,
    date,
    normalisedMerchant: "m",
    displayName: "M",
  });
  return {
    id: "m-monthly",
    normalisedMerchant: "m",
    displayName: "M",
    typicalAmount: 150000,
    interval: "monthly",
    lastChargeDate: "2026-03-01",
    nextExpectedDate: "2026-03-31",
    estimatedMonthlyCost: 150000,
    chargeCount: 3,
    sourceCharges: [
      charge(150000, "2026-01-01"),
      charge(150000, "2026-02-01"),
      charge(150000, "2026-03-01"),
    ],
    status: "active",
    ...over,
  };
}

describe("headline and sub line", () => {
  it("zero state", () => {
    expect(headline(totals())).toBe("Nothing is haunting you.");
    expect(subLine(totals())).toBeNull();
  });

  it("one charge", () => {
    const t = totals({ monthlyKobo: 150000, yearlyKobo: 1800000, activeCount: 1 });
    expect(headline(t)).toBe("You are haunted for NGN 1,500.00 a month.");
    expect(subLine(t)).toBe("That is NGN 18,000.00 a year, across one charge.");
  });

  it("several charges", () => {
    const t = totals({ monthlyKobo: 500000, yearlyKobo: 6000000, activeCount: 4 });
    expect(subLine(t)).toBe("That is NGN 60,000.00 a year, across four charges.");
  });

  it("more than ten charges uses digits", () => {
    const t = totals({ monthlyKobo: 100, yearlyKobo: 1200, activeCount: 11 });
    expect(subLine(t)).toBe("That is NGN 12.00 a year, across 11 charges.");
  });

  it("one lapsed", () => {
    const t = totals({ monthlyKobo: 500000, yearlyKobo: 6000000, activeCount: 2, lapsedCount: 1 });
    expect(subLine(t)).toBe(
      "That is NGN 60,000.00 a year, across two charges. One has gone quiet and is not counted.",
    );
  });

  it("several lapsed", () => {
    const t = totals({ monthlyKobo: 500000, yearlyKobo: 6000000, activeCount: 2, lapsedCount: 2 });
    expect(subLine(t)).toBe(
      "That is NGN 60,000.00 a year, across two charges. Two have gone quiet and are not counted.",
    );
  });
});

describe("Caretaker lines", () => {
  it("hero without a risen stone", () => {
    expect(heroCaretaker(totals({ activeCount: 2 }))).toBe(
      "I counted them twice. Pick a stone and I will show you the charges behind it.",
    );
  });

  it("hero with a risen stone", () => {
    expect(heroCaretaker(totals({ activeCount: 2, risenCount: 1 }))).toBe(
      "I counted them twice. One came back after you exorcised it. Pick a stone and I will show you the charges behind it.",
    );
  });

  it("unreadable lines", () => {
    expect(unreadableLine(1)).toBe(
      "This one gave me nothing, so it is left out of the numbers above. Fix the text and paste again.",
    );
    expect(unreadableLine(2)).toBe(
      "These two gave me nothing, so they are left out of the numbers above. Fix the text and paste again.",
    );
    expect(unreadableLine(5)).toBe(
      "These gave me nothing, so they are left out of the numbers above. Fix the text and paste again.",
    );
  });

  it("toast", () => {
    expect(toastText("MoonLit TV")).toBe(
      "MoonLit TV is in the graveyard. Cancel it with them too.",
    );
  });

  it("exorcise panel", () => {
    expect(exorcisePanelLine("MoonLit TV", false)).toBe(
      "This marks it as cancelled here. You still have to cancel it with MoonLit TV; I cannot do that for you.",
    );
    expect(exorcisePanelLine("MoonLit TV", true)).toBe(
      "It charged you again after you exorcised it. Cancel it with MoonLit TV first, or it will rise again.",
    );
  });
});

describe("billingLine", () => {
  it("monthly", () => {
    expect(billingLine(make())).toBe("a month");
  });
  it("weekly", () => {
    expect(billingLine(make({ interval: "weekly", typicalAmount: 250000 }))).toBe(
      "a month, billed NGN 2,500.00 every week",
    );
  });
  it("yearly", () => {
    expect(billingLine(make({ interval: "yearly", typicalAmount: 1200000 }))).toBe(
      "a month, billed NGN 12,000.00 every year",
    );
  });
});

describe("ledgerSummary", () => {
  it("without an out-of-tolerance charge", () => {
    expect(ledgerSummary(make())).toBe("3 charges, typically NGN 1,500.00 each.");
  });

  it("with one out-of-tolerance charge", () => {
    const h = make();
    h.sourceCharges[1] = { ...h.sourceCharges[1], amount: 225000 };
    expect(ledgerSummary(h)).toBe(
      "3 charges, typically NGN 1,500.00 each. One charge was different and is left out of the pattern.",
    );
  });
});
