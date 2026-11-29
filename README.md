# Graveyard

Paste your bank debit alerts. Graveyard finds the charges that keep coming back
(your "hauntings"), adds up what they cost you each month, and lets you
exorcise the ones you no longer want.

Everything runs in your browser. There are no accounts and no servers, and your
alerts never leave your device.

**Live demo:** https://graveyard-gamma.vercel.app/
**Built for:** Kiroween 2026, Costume Contest category

> All sample data in this project is made up. Never paste real bank messages
> into a demo.

## What you see

- One headline number: what you are haunted for each month, and each year.
- A row of gravestones, one per haunting. A taller stone costs more each month.
  A lit window means still charging you, a red window means it came back after
  you exorcised it, and a dark window means it missed its last charge.
- Select a stone to see every charge behind it, with the odd one out marked.
- **Exorcise** a haunting by holding a button for one second. The stone sinks
  and moves to the graveyard. You can undo it for eight seconds. Graveyard does
  not cancel anything with the merchant, and says so.
- Lines it could not read are listed, with the reason, instead of being dropped
  silently.
- Your state is saved in this browser only (`localStorage`).

## How it works

1. **Parse.** Alerts in three formats are turned into debit records. Amounts are
   stored as whole kobo (integers), never floats. Dates are read as
   day/month/year and handled as UTC days.
   Credits, unsupported currencies and unreadable lines are rejected with a
   specific reason.
2. **Detect.** Records are grouped by merchant. A group counts as a haunting
   when at least three charges sit within 10% of the median amount and their
   gaps fit a weekly, monthly or yearly rhythm.
3. **Cost.** Each haunting gets an estimated monthly cost, a next expected date
   and a status: active or lapsed.
4. **Exorcise.** Cancel a haunting and it is buried in the graveyard. If it is
   charged again later, it rises again and is marked.

Supported alert shapes, all with made-up examples:

- Format A: lines labelled `Amt`, `Desc` and `Date`
- Format B: one line, such as `Your account was debited NGN 1,200.00 for NeonBites Delivery on 07/04/2024. Ref: TRF-00042.`
- Format C: lines labelled `Amount`, `Description` and `Value Date`

Only naira (NGN) debits are counted. Real bank alerts vary a lot between banks,
so supporting more real formats is the main next step. Real data is deliberately
not part of this demo.

## Tech

Next.js 16 (App Router), TypeScript (strict), Tailwind CSS 4, Vitest and
fast-check.

- `src/lib/`: the core logic, with no UI dependencies. `alertParser.ts`,
  `hauntingDetector.ts`, `formatNaira.ts` (the only place money is formatted).
- `src/ui-logic/`: pure, tested logic behind the screen: the yard model,
  exorcise and undo, epitaphs and copy, storage, sample alerts, hold timing and
  a contrast helper.
- `src/components/`: the interface. Two motions only (stones rise once on load,
  a stone sinks on exorcise), and both are switched off under
  `prefers-reduced-motion`.

Accessibility: 44px touch targets, visible focus rings, `aria-pressed` on
stones, live regions for the total and the undo toast, and a keyboard
alternative to the one-second hold.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # run the test suite
npx tsc --noEmit   # type check
npm run build      # production build
```

## Built with Kiro

This project was built spec-first with Kiro's agent. Kiro wrote the code. I
wrote and reviewed the specs, ran every test myself, and checked the results.

- **Specs:** two specs under `.kiro/specs/`. `graveyard-core-logic` covers the
  parser and detector. `graveyard-ui` covers the interface, from the logic
  behind it to the components and the final accessibility pass. Each has
  requirements, a design and a task list, and Kiro worked through the tasks one
  at a time.
- **Steering:** `.kiro/steering/` holds the project rules Kiro follows on every
  task: integer kobo, UTC dates, vocabulary, the Caretaker's voice, design
  tokens, the two motions, and the import rules.
- **Property-based tests:** 359 tests across 22 files pass, including fast-check
  property tests for the parser, the detector, the yard model, storage, copy
  and dates.
- **Mutation checks:** after each important property test I broke the code on
  purpose and confirmed the test failed. This caught a real problem: one
  property passed under the wrong mutation because its generator was too weak,
  so I strengthened it. The tests are meant to fail when the code is wrong.
- **Hook:** `.kiro/hooks/test-on-save.json` runs the test suite when Kiro saves
  a file in `src/lib/`. It fires when Kiro's agent edits a file, not when I
  save by hand. On Windows the path matcher also had to accept backslashes,
  which I only found by testing the hook with a marker command.

### AI assistance

The visual design boards and the first drafts of the UI spec were produced
with Claude, then refined and implemented in Kiro. Kiro wrote the application
code, and I ran and checked every test myself.

## Licence

MIT. See `LICENSE`.
