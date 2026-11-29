import { describe, it, expect } from "vitest";
import { generateSample } from "./sampleAlerts";

const T = "2026-06-15";

const FABLEFIT_BLOCKS = [
  "Debit Alert\nAmt: NGN 15,000.00\nDesc: FableFit Gym\nDate: 18/12/2025",
  "Your account has been debited NGN 15,000.00 for FableFit Gym on 17/01/2026",
  "Debit Alert\nAmount: NGN 15,000.00\nDescription: FableFit Gym\nValue Date: 2026-02-16",
  "Debit Alert\nAmt: NGN 15,000.00\nDesc: FableFit Gym\nDate: 18/03/2026",
  "Your account has been debited NGN 15,000.00 for FableFit Gym on 17/04/2026",
  "Debit Alert\nAmount: NGN 22,500.00\nDescription: FableFit Gym\nValue Date: 2026-05-02",
  "Debit Alert\nAmt: NGN 15,000.00\nDesc: FableFit Gym\nDate: 17/05/2026",
];

const TAIL_BLOCKS = [
  "Credit Alert\nAmt: NGN 500,000.00\nDesc: Salary Payment\nDate: 13/06/2026",
  "Debit Alert\nAmt: USD 12.00\nDesc: StreamBox US\nDate: 10/06/2026",
  "Your one-time code is 482913. Do not share it with anyone.",
];

describe("generateSample (reference date 2026-06-15)", () => {
  const sample = generateSample(T);

  it("starts with the FableFit Gym alerts in full, rotating shapes A, B, C", () => {
    expect(sample.text.startsWith(FABLEFIT_BLOCKS.join("\n\n") + "\n\n")).toBe(true);
  });

  it("ends with the credit, USD and non-alert lines in full", () => {
    expect(sample.text.endsWith("\n\n" + TAIL_BLOCKS.join("\n\n"))).toBe(true);
  });

  it("contains the expected number of alert blocks", () => {
    // 7 FableFit + 6 + 6 + 8 + 6 + 5 + 4 charges, plus 3 tail lines.
    expect(sample.text.split("\n\n")).toHaveLength(7 + 6 + 6 + 8 + 6 + 5 + 4 + 3);
  });

  it("seeds exactly the three exorcised records as literals", () => {
    expect(sample.exorcised).toEqual({
      "moonlit-tv-monthly": {
        id: "moonlit-tv-monthly",
        displayName: "MoonLit TV",
        exorcisedOn: "2026-05-08",
        monthlyKobo: 600_000,
        paidKobo: 4_200_000,
        chargeCount: 7,
      },
      "hex-gaming-pass-monthly": {
        id: "hex-gaming-pass-monthly",
        displayName: "Hex Gaming Pass",
        exorcisedOn: "2026-05-22",
        monthlyKobo: 100_000,
        paidKobo: 2_400_000,
        chargeCount: 24,
      },
      "cryptnote-monthly": {
        id: "cryptnote-monthly",
        displayName: "CryptNote",
        exorcisedOn: "2026-04-27",
        monthlyKobo: 450_000,
        paidKobo: 2_250_000,
        chargeCount: 5,
      },
    });
  });

  it("is deterministic for the same reference date", () => {
    expect(generateSample(T)).toEqual(sample);
  });
});
