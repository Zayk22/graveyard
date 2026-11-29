import { formatNaira } from "../lib/index";
import type { Interval } from "../lib/types";
import { addDays } from "./dates";
import type { ExorcisedRecord } from "./types";

interface SampleMerchant {
  name: string;
  interval: Interval;
  /** Number of regular charges. */
  count: number;
  amountKobo: number;
  /** Offset in days before the reference date for the last regular charge. */
  lastOffset: number;
  /** Optional extra charge outside the amount tolerance. */
  outlier?: { amountKobo: number; offset: number };
}

const GAP_DAYS: Record<Interval, number> = { weekly: 7, monthly: 30, yearly: 365 };

const MERCHANTS: readonly SampleMerchant[] = [
  {
    name: "FableFit Gym",
    interval: "monthly",
    count: 6,
    amountKobo: 1_500_000,
    lastOffset: 29,
    // One extra charge at 2,250,000 kobo, dated between the two newest regular charges.
    outlier: { amountKobo: 2_250_000, offset: 44 },
  },
  { name: "NeonBites Delivery", interval: "weekly", count: 6, amountKobo: 250_000, lastOffset: 4 },
  { name: "GhostRide Premium", interval: "monthly", count: 6, amountKobo: 750_000, lastOffset: 25 },
  { name: "MoonLit TV", interval: "monthly", count: 8, amountKobo: 600_000, lastOffset: 24 },
  { name: "ZapTunes Streaming", interval: "monthly", count: 6, amountKobo: 450_000, lastOffset: 12 },
  { name: "OldMoon VPN", interval: "monthly", count: 5, amountKobo: 300_000, lastOffset: 75 },
  { name: "GrimVault Backup", interval: "yearly", count: 4, amountKobo: 1_200_000, lastOffset: 120 },
];

/** MoonLit TV is seeded as exorcised this many days before the reference date. */
const MOONLIT_EXORCISED_OFFSET = 38;

function toId(name: string, interval: Interval): string {
  return `${name.toLowerCase().replace(/ /g, "-")}-${interval}`;
}

/** "2026-03-09" to "09/03/2026". */
function toDmy(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Rotating alert shapes: A (Amt/Desc/Date), B (one line), C (Amount/Description/Value Date). */
function renderAlert(shape: number, amountKobo: number, name: string, iso: string): string {
  const amount = formatNaira(amountKobo);
  switch (shape % 3) {
    case 0:
      return `Debit Alert\nAmt: ${amount}\nDesc: ${name}\nDate: ${toDmy(iso)}`;
    case 1:
      return `Your account has been debited ${amount} for ${name} on ${toDmy(iso)}`;
    default:
      return `Debit Alert\nAmount: ${amount}\nDescription: ${name}\nValue Date: ${iso}`;
  }
}

/**
 * Builds made-up alert text and seeded exorcised records, relative to the
 * reference date `referenceDate` (YYYY-MM-DD). Uses only the date helpers, never the clock.
 */
export function generateSample(referenceDate: string): {
  text: string;
  exorcised: Record<string, ExorcisedRecord>;
} {
  const t = referenceDate;
  const blocks: string[] = [];
  const exorcised: Record<string, ExorcisedRecord> = {};
  let shapeIndex = 0;

  for (const m of MERCHANTS) {
    const charges: Array<{ date: string; amountKobo: number }> = [];
    for (let k = 0; k < m.count; k++) {
      charges.push({
        date: addDays(t, -(m.lastOffset + k * GAP_DAYS[m.interval])),
        amountKobo: m.amountKobo,
      });
    }
    if (m.outlier) {
      charges.push({ date: addDays(t, -m.outlier.offset), amountKobo: m.outlier.amountKobo });
    }
    charges.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    for (const c of charges) {
      blocks.push(renderAlert(shapeIndex, c.amountKobo, m.name, c.date));
      shapeIndex++;
    }

    if (m.name === "MoonLit TV") {
      const exorcisedOn = addDays(t, -MOONLIT_EXORCISED_OFFSET);
      const upTo = charges.filter((c) => c.date <= exorcisedOn);
      const id = toId(m.name, m.interval);
      exorcised[id] = {
        id,
        displayName: m.name,
        exorcisedOn,
        monthlyKobo: m.amountKobo,
        paidKobo: upTo.reduce((sum, c) => sum + c.amountKobo, 0),
        chargeCount: upTo.length,
      };
    }
  }

  // One credit alert (silently excluded), one USD alert and one non-alert line (both unreadable).
  blocks.push(
    `Credit Alert\nAmt: ${formatNaira(50_000_000)}\nDesc: Salary Payment\nDate: ${toDmy(addDays(t, -2))}`,
  );
  blocks.push(
    `Debit Alert\nAmt: USD 12.00\nDesc: StreamBox US\nDate: ${toDmy(addDays(t, -5))}`,
  );
  blocks.push("Your one-time code is 482913. Do not share it with anyone.");

  // Seeded buried records that no longer appear in the alert text.
  exorcised["hex-gaming-pass-monthly"] = {
    id: "hex-gaming-pass-monthly",
    displayName: "Hex Gaming Pass",
    exorcisedOn: addDays(t, -24),
    monthlyKobo: 100_000,
    paidKobo: 2_400_000,
    chargeCount: 24,
  };
  exorcised["cryptnote-monthly"] = {
    id: "cryptnote-monthly",
    displayName: "CryptNote",
    exorcisedOn: addDays(t, -49),
    monthlyKobo: 450_000,
    paidKobo: 2_250_000,
    chargeCount: 5,
  };

  return { text: blocks.join("\n\n"), exorcised };
}
