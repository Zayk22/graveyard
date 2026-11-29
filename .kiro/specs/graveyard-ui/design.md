# Design Document

## Overview

Graveyard UI is a single Next.js App Router page. All behaviour that can be pure lives in `src/ui-logic/` as small, individually tested modules. React components in `src/components/` only render view models and forward events. The core logic in `src/lib/` is used as it is and is never edited.

Data flow:

1. The page reads stored state (alert text and exorcised records) from localStorage inside try/catch.
2. It computes the Reference date once with `todayUtcIso()`.
3. It calls `parseAlerts(text, referenceDate)` and `detectHauntings(records, referenceDate)` from `src/lib/index.ts`.
4. `buildYard(hauntings, exorcised)` classifies every haunting and returns a `YardView`.
5. Components render the `YardView`. Exorcise and Undo update the stored state, which re-runs steps 4 and 5.

All field names for `Haunting`, `DebitRecord` and `UnparseableMessage` are taken from `src/lib/types.ts`. Read that file before writing any code that touches them.

Imports: functions (`parseAlerts`, `detectHauntings`, `formatNaira`) come from `src/lib/index.ts`. Types come from `import type { DebitRecord, UnparseableMessage, Interval, Haunting, HauntingStatus } from "../lib/types"` (relative path, never the `@/` alias, because vitest has no alias). All imports in `src/ui-logic` and `src/components` are relative.

## Architecture

```
src/
  app/
    layout.tsx            fonts (next/font), metadata, <html lang="en">
    page.tsx              client page: wires the hook to the components
    globals.css           colour tokens (source of truth) as CSS variables and an @theme block, keyframes, reduced motion
  components/
    Caretaker.tsx         lantern icon + one line of text
    Header.tsx            logo mark, "Paste more alerts"
    Hero.tsx              headline, sub line, Caretaker line, legend
    Skyline.tsx           the row of stones, ground line, fog, moon
    Stone.tsx             one stone button
    Ledger.tsx            heading, epitaph, summary, charge rows
    ExorcisePanel.tsx     copy, yearly line, HoldButton, confirm dialog
    HoldButton.tsx        press-and-hold with progress, Enter/Space alternative
    GraveyardSection.tsx  tally and cards
    UnreadableLines.tsx   heading, Caretaker line, rows
    PasteForm.tsx         first visit and "paste more" form
    UndoToast.tsx         aria-live toast with Undo
    icons.tsx             lantern, lock, stone mark (inline SVG)
  ui-logic/
    types.ts              StoneState, ExorcisedRecord, StoredState, StoneView, YardView
    dates.ts              todayUtcIso, formatDay, daysBetween, addDays
    reasons.ts            reasonText, countWord, isWholeInputError
    yard.ts               classify, buildYard, totals, stone height, tolerance check, applyExorcise, undoExorcise
    epitaph.ts            epitaph and buried epitaph
    copy.ts               headline, sub line, Caretaker lines, billingLine, ledgerSummary (pure string builders)
    storage.ts            STORAGE_KEY, serialise, parseStored, load, save
    sampleAlerts.ts       generateSample(referenceDate)
    holdProgress.ts       holdProgress(elapsedMs)
    tokens.ts             mirror of the colour tokens, only for the contrast tests, plus the text/background pairs
    contrast.ts           contrastRatio(hexA, hexB)
    useGraveyard.ts       React hook: state, actions (submit, trySample, exorcise, undo). Calls applyExorcise and undoExorcise only; no exorcise logic of its own
```

Tests sit next to the files they test (`*.test.ts`, and `*.property.test.ts` for fast-check).

## Components and Interfaces

All functions are pure unless stated. Money is integer kobo.

```ts
// types.ts
export type StoneState = 'active' | 'lapsed' | 'risen';

export interface ExorcisedRecord {
  id: string;            // the haunting id from the detector
  displayName: string;
  exorcisedOn: string;   // ISO date, the Reference date at the time
  monthlyKobo: number;
  paidKobo: number;      // sum of source charges up to and including exorcisedOn
  chargeCount: number;   // count of those charges
}

export interface StoredState {
  version: 1;
  alertsText: string;
  exorcised: Record<string, ExorcisedRecord>;
}

export interface StoneView {
  haunting: Haunting;    // from src/lib
  state: StoneState;
  heightPx: number;
  exorcisedOn?: string;  // present when risen
}

export interface YardView {
  stones: StoneView[];                 // active, lapsed and risen, detector order
  buried: ExorcisedRecord[];           // buried records, most recent first
  totals: {
    monthlyKobo: number;               // active + risen only
    yearlyKobo: number;                // monthlyKobo * 12
    activeCount: number;               // active + risen
    lapsedCount: number;
    risenCount: number;
  };
  buriedTotals: { monthlyKobo: number; paidKobo: number; yearlyKobo: number };
}
```

```ts
// dates.ts
export function todayUtcIso(now?: Date): string;           // the only place "now" is read
export function formatDay(iso: string, withYear?: boolean): string; // "28 Nov 2026" or "28 Nov"
export function daysBetween(fromIso: string, toIso: string): number; // signed, UTC day numbers
export function addDays(iso: string, days: number): string;

// reasons.ts
export function reasonText(reason: string): string;        // unknown -> "Something went wrong. Try again."
export function countWord(n: number): string;              // "one".."ten", then digits
// True for the whole-input errors returned by parseAlerts: reason is "input too large" or "invalid reference date".
export function isWholeInputError(u: UnparseableMessage): boolean;

// yard.ts
export function classify(h: Haunting, rec: ExorcisedRecord | undefined): 'active' | 'lapsed' | 'risen' | 'buried';
export function isOutsideTolerance(amountKobo: number, typicalKobo: number): boolean; // integer math, >10%
export function stoneHeight(monthlyKobo: number, maxMonthlyKobo: number): number;     // 232 + ratio * 170, rounded
export function buildYard(hauntings: Haunting[], exorcised: Record<string, ExorcisedRecord>): YardView;
export function makeExorcisedRecord(h: Haunting, referenceDate: string): ExorcisedRecord;
// Returns a new StoredState with exorcised[h.id] = makeExorcisedRecord(h, today). Replaces any existing record (re-exorcise sets the date to today). Does not mutate state.
export function applyExorcise(state: StoredState, h: Haunting, today: string): StoredState;
// Returns { ...state, exorcised: previous.exorcised }. `previous` is the StoredState captured before applyExorcise. Does not mutate either argument.
export function undoExorcise(state: StoredState, previous: StoredState): StoredState;

// epitaph.ts
export function epitaph(h: Haunting, state: StoneState, exorcisedOn?: string): string;
export function buriedEpitaph(rec: ExorcisedRecord): string;

// copy.ts
export function headline(totals: YardView['totals']): string;
export function subLine(totals: YardView['totals']): string | null;  // "across one charge" when activeCount is 1, else "across {count word} charges"
export function heroCaretaker(totals: YardView['totals']): string;
export function unreadableLine(count: number): string;
export function toastText(name: string): string;
export function billingLine(h: Haunting): string;                    // requirement 3.2: "a month", or "a month, billed {typical amount} every week" / "every year"
export function ledgerSummary(h: Haunting): string;                  // requirement 4.3: charge count, typical amount, and "One charge was different and is left out of the pattern" for out-of-tolerance charges (uses isOutsideTolerance)

// storage.ts
export const STORAGE_KEY = 'graveyard:v1';
export function serialise(s: StoredState): string;
export function parseStored(raw: string | null): StoredState | null;   // never throws
export function loadState(): StoredState | null;                       // try/catch, never throws
export function saveState(s: StoredState): void;                       // try/catch, never throws

// sampleAlerts.ts
export function generateSample(referenceDate: string): { text: string; exorcised: Record<string, ExorcisedRecord> };

// holdProgress.ts
export function holdProgress(elapsedMs: number, holdMs?: number): number; // clamped 0..1, holdMs default 1000

// contrast.ts / tokens.ts
export function contrastRatio(foregroundHex: string, backgroundHex: string): number;
export const TEXT_PAIRS: ReadonlyArray<{ name: string; fg: string; bg: string }>;
```

`classify` rules:

- No exorcised record: `lapsed` if the haunting status is lapsed, otherwise `active`.
- Record exists and `lastChargeDate` is later than `exorcisedOn`: `risen`.
- Record exists and `lastChargeDate` is on or before `exorcisedOn`: `buried`.
- A record whose id is not in the detected hauntings is buried and comes from the stored snapshot.

`epitaph` templates are exactly those in the steering file. `paid` is the sum of all `sourceCharges` amounts for active and lapsed, formatted with `formatNaira`. For lapsed, "Went quiet on {D Mon}" uses the haunting's `nextExpectedDate`. For risen, days = `daysBetween(exorcisedOn, first source charge date after exorcisedOn)`.

Stone height: `maxMonthlyKobo` passed to `stoneHeight` is the maximum `estimatedMonthlyCost` over all stones drawn in the yard (active, lapsed and risen). Buried hauntings are not drawn and are excluded. If the maximum is 0 there are no stones to size.

Sample generator (all by UTC day arithmetic from the Reference date `t`, amounts in kobo, gaps: weekly 7, monthly 30, yearly 365 days):

| Merchant | Interval | Charges | Last charge | Notes |
|---|---|---|---|---|
| FableFit Gym | monthly | 6 at 1,500,000 kobo | t - 29 | one charge at 2,250,000 kobo |
| NeonBites Delivery | weekly | 6 at 250,000 | t - 4 | |
| GhostRide Premium | monthly | 6 at 750,000 | t - 25 | |
| MoonLit TV | monthly | 8 at 600,000 | t - 24 | exorcised record seeded with exorcisedOn = t - 38, paid and count for charges up to that date |
| ZapTunes Streaming | monthly | 6 at 450,000 | t - 12 | |
| OldMoon VPN | monthly | 5 at 300,000 | t - 75 | lapsed |
| GrimVault Backup | yearly | 4 at 1,200,000 | t - 120 | |

Alert shapes rotate across A (`Amt/Desc/Date`, DD/MM/YYYY), B (one line, DD/MM/YYYY) and C (`Amount/Description/Value Date`, ISO). Add one credit alert, one USD alert and one non-alert line. Seeded buried records: Hex Gaming Pass (monthly 100,000, paid 2,400,000, 24 charges, exorcised t - 24) and CryptNote (monthly 450,000, paid 2,250,000, 5 charges, exorcised t - 49).

`HoldButton` behaviour: on `pointerdown` start a `requestAnimationFrame` loop that sets progress from `holdProgress(elapsed)`; at 1 call `onComplete`; on `pointerup`, `pointercancel` or `pointerleave` cancel and reset. On `keydown` Enter or Space, prevent the default and open the native `<dialog>`; never start a timer for keyboard. The progress bar is a `transform: scaleX()` on a pseudo-element or span.

## Data Models

Stored in localStorage under `graveyard:v1` as `StoredState` JSON. `parseStored` accepts only an object with `version === 1`, a string `alertsText`, and an `exorcised` object whose values each have a string `id`, `displayName`, `exorcisedOn` (valid ISO date), and non-negative integer `monthlyKobo`, `paidKobo` and `chargeCount`. Anything else returns `null`.

## Correctness Properties

Property-based tests use fast-check. Dates are generated between 2000-01-01 and 2100-12-31. Money is generated as integer kobo.

1. **Yearly invariant.** For any `YardView`, `totals.yearlyKobo === totals.monthlyKobo * 12`, and `buriedTotals.yearlyKobo === buriedTotals.monthlyKobo * 12`. (Requirements 2.2, 6.3)
2. **Monthly total is exact.** `totals.monthlyKobo` equals the sum of `estimatedMonthlyCost` over hauntings classified active or risen, and never includes lapsed or buried. (2.1)
3. **Classification partition.** For any hauntings and any exorcised records, every haunting is classified into exactly one of active, lapsed, risen, buried. It is buried exactly when a record exists and `lastChargeDate <= exorcisedOn`, and risen exactly when a record exists and `lastChargeDate > exorcisedOn`. (7.1, 7.4)
4. **Date helpers.** For any valid ISO date and any integer n in a safe range, `daysBetween(a, addDays(a, n)) === n`, `daysBetween(a, b) === -daysBetween(b, a)`, and `formatDay(a)` matches `^\d{1,2} [A-Z][a-z]{2} \d{4}$`. Results do not depend on the process time zone. (10.2, 10.3)
5. **Storage round trip.** For any valid `StoredState`, `parseStored(serialise(s))` deep-equals `s`. For any arbitrary string, `parseStored` returns `null` or a valid state and never throws. (9.1, 9.3)
6. **Reason mapping is total.** For any string, `reasonText` returns a non-empty string, and returns exactly "Something went wrong. Try again." for strings that are not known reasons. (8.2)
7. **Sample is consistent.** For any Reference date between 2025-01-01 and 2100-12-31, running `parseAlerts` and `detectHauntings` on `generateSample(date).text` and classifying with the seeded records yields exactly the seven hauntings and states in the table, exactly two unparseable messages (unsupported currency, unrecognised format), and two buried cards. (11.1, 11.2, 11.3)
8. **Epitaph is deterministic and truthful.** For any haunting and state, `epitaph` returns the same string twice, contains the display name, contains `formatNaira` of the sum of all source charges (active, lapsed), and contains the correct charge count with "1 charge" singular. (4.2)
9. **Hold progress is clamped.** For any elapsed milliseconds, `holdProgress` is within 0 and 1, is monotonic non-decreasing, and equals 1 for any value at or above 1000. (5.2)
10. **Stone height is bounded.** For any monthly and max kobo with `0 <= monthly <= max` and `max > 0`, `stoneHeight` is an integer between 232 and 402 inclusive. (3.3)
11. **Contrast.** Every pair in `TEXT_PAIRS` has `contrastRatio >= 4.5`. (12.4)

Unit tests cover: `isOutsideTolerance` boundaries (exactly 10% is inside), `countWord`, headline and sub line copy for 0, 1 ("across one charge") and several hauntings, `makeExorcisedRecord` values, `applyExorcise` then `undoExorcise` restoring the previous state exactly, undo after a re-exorcise restoring the earlier exorcise date, `billingLine` for weekly, monthly and yearly, `ledgerSummary` with and without an out-of-tolerance charge, the lapsed epitaph using `nextExpectedDate`, `isWholeInputError`, `reasonText` for every reason in the steering file, and a test that reads `src/app/globals.css` as text and asserts every hex in `tokens.ts` appears in it.

## Error Handling

- Storage blocked or full: swallow the error, keep working in memory, show nothing.
- Corrupt storage: treated as empty.
- Whole-input errors. `parseAlerts` has no separate error field. For "input too large" (text over 200,000 characters) and "invalid reference date" it returns the normal `ParseResult` shape: `{ records: [], unparseable: [{ lineNumber: 1, reason: "input too large" | "invalid reference date", rawText: "" }] }`, exactly one entry. The UI code path: after `parseAlerts`, `isWholeInputError(u)` is true for an entry whose reason is one of those two strings and whose `rawText` is `""`. When the list contains such an entry, `UnreadableLines` shows only the Caretaker line and `reasonText(reason)` ("That is too much text. Paste fewer alerts." or "Something went wrong. Try again."). It does not show the "{n} alerts could not be read" heading, "Line 1" or an excerpt. No stones are drawn because `records` is empty, and the stored alert text is kept so the person can edit it. An "internal error" entry can also have `lineNumber: 1` and `rawText: ""`, but it is shown as a normal row.
- A haunting whose data would break rendering (for example no source charges): skip that stone rather than crash. Do not throw from render code.
- Dialog not supported: fall back to `window.confirm`. Do not add a library.

## Testing Strategy

- Vitest for unit tests, fast-check for properties (minimum 100 runs each).
- No component rendering tests and no Playwright in this spec. UI behaviour is checked by hand against the design boards.
- The developer runs `npx tsc --noEmit` and `npm test`. The agent runs no shell commands.
- The project uses Tailwind 4.3.3 and fast-check ^4.11.0 (both installed). Theme tokens go in an `@theme` block in `src/app/globals.css`; there is no `tailwind.config.ts`.
