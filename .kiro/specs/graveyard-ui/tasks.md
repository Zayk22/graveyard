# Implementation Plan

Rules for every task: functions come from `src/lib/index.ts` and types from `../lib/types` (relative paths, never the `@/` alias); do not run any shell command; only create or edit the files named in the task; never edit `src/lib/`; never weaken a failing test, report the counterexample instead. The developer runs `npx tsc --noEmit` and `npm test`.

- [x] 1. Design tokens, fonts and global styles
  - The project uses Tailwind 4 (4.3.3), so there is no `tailwind.config.ts`. Edit `src/app/globals.css` to define every token from `.kiro/steering/graveyard-ui.md` once as CSS variables and in an `@theme` block (colours, fonts, radii), plus the `rise` keyframes (800 ms, staggered by an inline delay) and a `prefers-reduced-motion` rule that removes it.
  - Edit `src/app/layout.tsx` to load Marcellus and Hanken Grotesk with `next/font/google` (latin subset, `display: swap`), set `<html lang="en">`, the page title "Graveyard" and a description.
  - Add base styles: dusk background, limestone text, lamp focus ring on `:focus-visible`, `font-variant-numeric: tabular-nums` for a `.num` class.
  - _Requirements: 12.1, 12.3, 12.5_

- [x] 2. Date helpers
  - [x] 2.1 Create `src/ui-logic/dates.ts` with `todayUtcIso`, `formatDay`, `daysBetween`, `addDays` using `Date.UTC` day numbers only. No local-time functions.
    - _Requirements: 10.1, 10.2, 10.3_
  - [x] 2.2 Create `src/ui-logic/dates.test.ts` with unit tests (month boundaries, leap days, year ends) and `src/ui-logic/dates.property.test.ts` for Property 4.
    - _Requirements: 10.2, 10.3_

- [ ] 3. Reasons and count words
  - [x] 3.1 Create `src/ui-logic/reasons.ts` with `reasonText` (mapping from the steering file, unknown reason to the fallback), `countWord` and `isWholeInputError` (true when the reason is "input too large" or "invalid reference date" and `rawText` is empty).
    - _Requirements: 2.5, 8.2, 8.5_
  - [x] 3.2 Create `src/ui-logic/reasons.test.ts` (every reason in the steering file, `countWord` 1 to 12, `isWholeInputError` for both whole-input reasons, for "internal error" and for an ordinary row) and `src/ui-logic/reasons.property.test.ts` for Property 6.
    - _Requirements: 8.2_

- [x] 4. Yard model
  - [x] 4.1 Create `src/ui-logic/types.ts` and `src/ui-logic/yard.ts` with `classify`, `isOutsideTolerance`, `stoneHeight`, `buildYard`, `makeExorcisedRecord`. Also add pure functions `applyExorcise(state, haunting, today)` and `undoExorcise(state, previous)` in `src/ui-logic/yard.ts`, as specified in the design. `maxMonthlyKobo` for `stoneHeight` is the maximum `estimatedMonthlyCost` over all drawn stones (active, lapsed, risen). Read `src/lib/types.ts` first for exact field names. Import types relatively from `../lib/types`. Use integer arithmetic only.
    - _Requirements: 2.1, 2.2, 3.1, 3.3, 5.4, 5.7, 5.8, 6.1, 6.3, 7.1, 7.2, 7.4_
  - [x] 4.2 Create `src/ui-logic/yard.test.ts` (tolerance boundaries, empty input, lapsed excluded, risen included, `makeExorcisedRecord` values; `applyExorcise` then `undoExorcise` restores the previous state exactly; undo after a re-exorcise restores the earlier exorcise date; neither function mutates its arguments) and `src/ui-logic/yard.property.test.ts` for Properties 1, 2, 3 and 10. Build arbitrary hauntings with integer kobo and ISO dates from 2000 to 2100.
    - _Requirements: 2.1, 2.2, 3.3, 7.1, 7.4_

- [x] 5. Epitaphs and copy
  - [x] 5.1 Create `src/ui-logic/epitaph.ts` and `src/ui-logic/copy.ts` using the exact templates in the steering file and `formatNaira` for all money. The lapsed epitaph uses `nextExpectedDate` for "Went quiet on {D Mon}". The sub line says "across one charge" for a count of one. In `src/ui-logic/copy.ts` also add `billingLine(haunting)` (the stone billing line, requirement 3.2) and `ledgerSummary(hauntings)` (requirement 4.3), as specified in the design.
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 3.2, 4.2, 4.3, 5.6, 6.2, 7.3, 8.1_
  - [x] 5.2 Create `src/ui-logic/epitaph.test.ts`, `src/ui-logic/copy.test.ts` (0, 1 and several hauntings; "across one charge"; one and several lapsed; risen variant; "1 charge" and "1 day" singulars; `billingLine` for monthly, weekly and yearly; `ledgerSummary` with no out-of-tolerance charge and with one) and `src/ui-logic/epitaph.property.test.ts` for Property 8.
    - _Requirements: 2.3, 4.2, 7.3_

- [x] 6. Storage
  - [x] 6.1 Create `src/ui-logic/storage.ts` with `STORAGE_KEY`, `serialise`, `parseStored`, `loadState`, `saveState`. Every storage access inside try/catch. Hand-written validation, no new library.
    - _Requirements: 9.1, 9.2, 9.3_
  - [x] 6.2 Create `src/ui-logic/storage.test.ts` (missing, malformed, wrong version, blocked storage via a throwing stub) and `src/ui-logic/storage.property.test.ts` for Property 5.
    - _Requirements: 9.1, 9.3_

- [x] 7. Sample alerts
  - [x] 7.1 Create `src/ui-logic/sampleAlerts.ts` with `generateSample(referenceDate)` following the table in the design document exactly. Seeded buried records: Hex Gaming Pass (monthly 100,000, paid 2,400,000, 24 charges, exorcised t - 24) and CryptNote (monthly 450,000, paid 2,250,000, 5 charges, exorcised t - 49).
    - _Requirements: 1.2, 11.1, 11.2, 11.3, 11.4_
  - [x] 7.2 Create `src/ui-logic/sampleAlerts.test.ts` with unit tests for one fixed reference date and `src/ui-logic/sampleAlerts.property.test.ts` for Property 7. If the property fails, report the counterexample and do not change the expectation.
    - _Requirements: 11.1, 11.2, 11.3_

- [x] 8. Hold progress, tokens and contrast
  - [x] 8.1 Create `src/ui-logic/holdProgress.ts`, `src/ui-logic/tokens.ts` (token values and `TEXT_PAIRS` for every text and background pair the design uses) and `src/ui-logic/contrast.ts`.
    - _Requirements: 5.2, 12.4_
  - [x] 8.2 Create `src/ui-logic/holdProgress.property.test.ts` (Property 9) and `src/ui-logic/contrast.property.test.ts` (Property 11). Also create `src/ui-logic/tokens.test.ts`, a unit test that reads `src/app/globals.css` as text (with `node:fs`) and asserts every hex in `tokens.ts` appears in it, compared case-insensitively.
    - _Requirements: 5.2, 12.1, 12.4_

- [x] 9. Checkpoint, logic complete
  - The developer runs `npx tsc --noEmit` and `npm test`. Stop and report. Do not continue until all tests pass.

- [x] 10. State hook
  - Create `src/ui-logic/useGraveyard.ts`: React hook holding stored state, computing the Reference date once per render pass with `todayUtcIso`, running `parseAlerts`, `detectHauntings` and `buildYard`, and exposing `submitText`, `trySample`, `exorcise`, `undo`, `selectedId`, `select`, `reopenPaste`. `exorcise` and `undo` only call `applyExorcise` and `undoExorcise` from `yard.ts` (keeping the previous state for undo) and contain no exorcise logic of their own. Persist with `saveState` after changes. Load with `loadState` after mount so server and client render match.
  - _Requirements: 1.2, 1.3, 1.4, 5.4, 5.7, 5.8, 9.1, 9.4, 10.1_

- [x] 11. Core components
  - Create `src/components/icons.tsx` (lantern, lock, stone mark), `src/components/Caretaker.tsx`, `src/components/Stone.tsx`, `src/components/Skyline.tsx` (row of stones, three shape variants, moss ground line, fog behind the stones, moon hidden below 760 px, staggered rise).
  - Follow the design boards "The yard, with hauntings" and "On a phone".
  - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6, 3.8, 3.9, 12.2, 12.3, 12.6_

- [x] 12. Hero and ledger
  - Create `src/components/Hero.tsx` (headline, sub line, Caretaker line, legend), `src/components/Ledger.tsx` (heading, epitaph, summary, rows with odd, next, mark and risen styling), `src/components/Header.tsx`.
  - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 4.1, 4.3, 4.4, 4.5, 4.6, 4.7_

- [x] 13. Exorcise
  - Create `src/components/HoldButton.tsx` (Enter or Space opens the confirm dialog), `src/components/ExorcisePanel.tsx` (native `<dialog>` confirm, fallback to `window.confirm`), `src/components/UndoToast.tsx` (`aria-live="polite"`, 8 seconds).
  - Add the sink animation in `src/app/globals.css` (transform and opacity only, removed under reduced motion).
  - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 12.3, 12.5_

- [x] 14. Graveyard, unreadable lines and paste form
  - Create `src/components/GraveyardSection.tsx`, `src/components/UnreadableLines.tsx` (whole-input errors show only the Caretaker line and the plain reason, via `isWholeInputError`), `src/components/PasteForm.tsx` (first visit and paste more, with the privacy note and the three alert shapes).
  - _Requirements: 1.1, 1.3, 1.5, 6.1, 6.2, 6.3, 6.4, 8.1, 8.3, 8.4_

- [ ] 15. Page wiring
  - Replace `src/app/page.tsx` with the client page that uses `useGraveyard` and renders: first visit when there is no stored text, otherwise Header, Hero, Skyline, Ledger with ExorcisePanel, GraveyardSection, UnreadableLines and the footer. Select the first stone by default. Keep the footer text exact.
  - _Requirements: 1.1, 1.5, 1.6, 3.7, 13.1, 13.2_

- [ ] 16. Responsive and accessibility pass
  - Edit only the components and CSS already created. Check 360, 390, 768 and 1280 pixel widths: no horizontal page scroll, stones scroll inside their own box, ledger stacks above the exorcise panel, 44 pixel targets, focus rings, `aria-pressed`, labels, `aria-live`.
  - _Requirements: 12.2, 12.3, 12.5_

- [ ] 17. Final checkpoint
  - The developer runs `npx tsc --noEmit` and `npm test` and checks the page against the design boards. Stop and report.
