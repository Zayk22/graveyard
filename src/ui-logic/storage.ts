import { daysBetween } from "./dates";
import type { ExorcisedRecord, StoredState } from "./types";

export const STORAGE_KEY = "graveyard:v1";

/** The slice of the Web Storage API this module uses. */
export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function serialise(s: StoredState): string {
  return JSON.stringify(s);
}

function isRecordObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isKobo(v: unknown): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
}

function isValidIsoDate(v: unknown): v is string {
  if (typeof v !== "string") return false;
  try {
    daysBetween(v, v);
    return true;
  } catch {
    return false;
  }
}

function parseRecord(key: string, v: unknown): ExorcisedRecord | null {
  if (!isRecordObject(v)) return null;
  const { id, displayName, exorcisedOn, monthlyKobo, paidKobo, chargeCount } = v;
  if (typeof id !== "string" || id !== key) return null;
  if (typeof displayName !== "string") return null;
  if (!isValidIsoDate(exorcisedOn)) return null;
  if (!isKobo(monthlyKobo) || !isKobo(paidKobo) || !isKobo(chargeCount)) return null;
  return {
    id,
    displayName,
    exorcisedOn,
    // + 0 turns a parsed -0 into 0.
    monthlyKobo: monthlyKobo + 0,
    paidKobo: paidKobo + 0,
    chargeCount: chargeCount + 0,
  };
}

/** Returns a validated, freshly built state, or null. Never throws. */
export function parseStored(raw: string | null): StoredState | null {
  if (typeof raw !== "string") return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecordObject(data)) return null;
    if (data.version !== 1) return null;
    if (typeof data.alertsText !== "string") return null;
    if (!isRecordObject(data.exorcised)) return null;

    const exorcised: Record<string, ExorcisedRecord> = {};
    for (const key of Object.keys(data.exorcised)) {
      if (key === "__proto__") return null;
      const rec = parseRecord(key, data.exorcised[key]);
      if (!rec) return null;
      exorcised[key] = rec;
    }
    return { version: 1, alertsText: data.alertsText, exorcised };
  } catch {
    return null;
  }
}

function defaultStorage(): StorageLike | undefined {
  try {
    return typeof window !== "undefined" ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

/** Reads and validates the stored state. Null when missing, blocked or invalid. Never throws. */
export function loadState(storage: StorageLike | undefined = defaultStorage()): StoredState | null {
  try {
    if (!storage) return null;
    return parseStored(storage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Writes the state. Silently does nothing when storage is missing or blocked. Never throws. */
export function saveState(
  s: StoredState,
  storage: StorageLike | undefined = defaultStorage(),
): void {
  try {
    if (!storage) return;
    storage.setItem(STORAGE_KEY, serialise(s));
  } catch {
    // Storage is blocked or full. The app keeps working in memory.
  }
}
