import type { Haunting } from "../lib/types";

export type StoneState = "active" | "lapsed" | "risen";

export interface ExorcisedRecord {
  /** The haunting id from the detector. */
  id: string;
  displayName: string;
  /** ISO date, the Reference date at the time of the exorcise. */
  exorcisedOn: string;
  /** Integer kobo. */
  monthlyKobo: number;
  /** Integer kobo: sum of source charges up to and including exorcisedOn. */
  paidKobo: number;
  /** Count of the charges summed into paidKobo. */
  chargeCount: number;
}

export interface StoredState {
  version: 1;
  alertsText: string;
  exorcised: Record<string, ExorcisedRecord>;
}

export interface StoneView {
  haunting: Haunting;
  state: StoneState;
  heightPx: number;
  /** Present when the stone is risen. */
  exorcisedOn?: string;
}

export interface YardView {
  /** Active, lapsed and risen stones, in detector order. */
  stones: StoneView[];
  /** Buried records, most recent first. */
  buried: ExorcisedRecord[];
  totals: {
    /** Active and risen only. */
    monthlyKobo: number;
    /** monthlyKobo * 12. */
    yearlyKobo: number;
    /** Active plus risen. */
    activeCount: number;
    lapsedCount: number;
    risenCount: number;
  };
  buriedTotals: { monthlyKobo: number; paidKobo: number; yearlyKobo: number };
}
