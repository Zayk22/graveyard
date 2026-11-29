# Graveyard UI steering

These rules apply to every task that touches the UI. Read them before writing any code.

## Working rules for the agent
- Do not run any shell command. Do not use npm, npx, vitest, tsc, git, cmd or PowerShell. The developer runs `npx tsc --noEmit` and `npm test` and will report the output.
- Only create or edit the files named in the current task. Do not edit anything in `src/lib/`. Do not create other files.
- Do not add libraries. Use React, Next.js, Tailwind, Vitest and fast-check only. Use the native `<dialog>` element for dialogs.
- If a requirement is unclear or a test fails, stop and report. Never weaken or delete a failing test or property to make it pass. Report the counterexample.
- Field names for `Haunting`, `DebitRecord` and `UnparseableMessage` come from `src/lib/types.ts`. Read that file. Never rename or change them.

## Concept
The app is a cross-section of a graveyard. A skyline of tombstones stands above ground, one stone per haunting. A ledger sits below with the detail. The theme must carry function: a stone's height shows its monthly cost, and its window shows its status.

## Vocabulary (use these words everywhere, never synonyms)
- haunting: a detected recurring charge
- stone: a haunting drawn as a tombstone
- exorcise: cancel a haunting (button, toast, history all say "exorcise")
- graveyard: the list of exorcised hauntings
- risen: a haunting that charged again after it was exorcised
- unreadable lines: alerts the parser rejected
- the Caretaker: the voice of the app (see Voice)

Parser reason to plain text shown to the user:
- unsupported currency: "Not in naira"
- invalid amount: "The amount could not be read"
- invalid date: "The date does not exist"
- missing date: "No date found"
- missing merchant: "No merchant name found"
- ambiguous alert type: "Looks like both a debit and a credit"
- unrecognised format: "Does not look like a debit alert"
- input too large: "That is too much text. Paste fewer alerts." (returned by `parseAlerts` as a single entry in `unparseable`, with `records` empty; see design Error Handling)
- invalid reference date, internal error, or any unknown reason: "Something went wrong. Try again."

## Stone states
- active: limestone stone, lamp window (lit)
- lapsed (missed its last expected charge): grey stone, dark window, not counted in the total
- risen (charged again after exorcise): limestone stone, zobo window, a zobo badge reading "It came back", counted in the total
- buried (exorcised): not in the yard. A card in the graveyard.

## Voice: the Caretaker
The Caretaker is dry, brief and useful. First person, plain words, no exclamation marks, no emoji. One or two sentences. Every line tells the person what to do next or what the number means. Errors never apologise and never blame.

Exact copy:
- Headline: "You are haunted for {monthly} a month." Zero state: "Nothing is haunting you."
- Sub line: "That is {yearly} a year, across {count word} charges. {lapsed sentence}". When the count is one, it says "across one charge" instead.
  - lapsed sentence: for one, "One has gone quiet and is not counted."; for several, "{Count word} have gone quiet and are not counted." (for example "Two have gone quiet and are not counted."). Omit it when none are lapsed.
- Hero caretaker line, with a risen stone: "I counted them twice. One came back after you exorcised it. Pick a stone and I will show you the charges behind it."
- Hero caretaker line, without: "I counted them twice. Pick a stone and I will show you the charges behind it."
- First visit: "Nothing here yet. Paste a few alerts and I will see what is lurking."
- Unreadable lines: "{These two|This one|These} gave me nothing, so {they are|it is} left out of the numbers above. Fix the text and paste again."
- Exorcise panel: "This marks it as cancelled here. You still have to cancel it with {name}; I cannot do that for you."
- Exorcise panel, risen: "It charged you again after you exorcised it. Cancel it with {name} first, or it will rise again."
- Toast after exorcise: "{name} is in the graveyard. Cancel it with them too." with an Undo button.
- Graveyard empty: "The graveyard is empty. Exorcise a charge and it sinks down here, with a record of what it cost you."

Epitaphs are generated from data by a pure function, never typed by hand:
- active: "Here lies {paid}, taken by {name} in {n} charges. {tail}" with tail by interval: weekly "It strikes every week.", monthly "It is still breathing.", yearly "It only wakes once a year."
- lapsed: "Here lies {paid}, taken by {name} in {n} charges. Went quiet on {D Mon}. Resting, or hiding?" where {D Mon} is the haunting's `nextExpectedDate`.
- risen: "It came back. Charged again {days} days after you exorcised it." One day: "1 day".
- buried card: "Took {paid} in {n} charges. Takes nothing now."
`{paid}` is the sum of all source charges, formatted with formatNaira. Use "1 charge" for one.

## Design tokens
Colour tokens are defined in `src/app/globals.css` (CSS variables and the Tailwind theme). `src/ui-logic/tokens.ts` mirrors them only for the contrast tests, and a unit test checks that every hex in it appears in `globals.css`. Components never hard-code hex.
- dusk #231F38 (page), soil #15121D (below ground), panel #1C1928, grave #2D2A3D
- limestone #CBCEC4 (stone, main text), stone-ink #26252E (text on stone)
- lamp #F2B45E (lit window, Caretaker text, focus ring), zobo #B3265A (danger, risen, exorcise button), zobo-text #F29DB8 (text on dark for risen notes), moss #5E7A5B (ground line), fog #A9AEC4 (muted text)
- Fonts via next/font: Marcellus (headings, stone names, Caretaker, epitaphs), Hanken Grotesk (everything else). Tabular numerals for every amount.
- Shape: stones are arches with three shape variants chosen by index. Cards 14px radius. Controls 10px radius. Pills 9999px.
- Stone height in px = 232 + (monthlyKobo / maxMonthlyKobo) * 170. `maxMonthlyKobo` is the maximum `estimatedMonthlyCost` over all stones drawn in the yard (active, lapsed and risen).

## Behaviour rules
- All money is shown with formatNaira only. Never format money by hand.
- Yearly = monthly kobo * 12, in integer kobo.
- Monthly total counts active and risen hauntings only.
- Reference date is today's UTC date, computed in exactly one function and passed to parseAlerts and detectHauntings. All date display uses UTC day arithmetic, never local time, never `toLocaleDateString`.
- Persist to localStorage under the key "graveyard:v1". Every read and write is inside try/catch. The app must work when storage is blocked.
- A haunting is risen when it was exorcised and its lastChargeDate is later than the exorcise date. Re-exorcising sets the exorcise date to today.
- "Try with made-up alerts" generates sample alerts relative to today so they are never stale, and seeds a small graveyard.
- Exorcise is a one-second press-and-hold with a progress bar. The keyboard alternative: Enter or Space opens a confirm dialog. Undo is available for 8 seconds in a toast.
- Accessibility: visible focus rings (lamp), text contrast of at least 4.5:1, 44px minimum touch targets, every stone reachable by keyboard with aria-pressed, aria-live on the toast, real buttons.
- Motion: exactly two. The stones rise once on first load. The stone sinks when exorcised. Both respect prefers-reduced-motion (no motion, instant swap).
- Layout: mobile first at 360 and 390 wide, then 768 and 1280. Stones scroll sideways on small screens. The ledger stacks above the exorcise panel.

## Don'ts
- No real bank data, no accounts, no network calls with user data.
- No generic card grids, no gradient washes, no glassmorphism, no emoji, no icon library. The only icons are the lantern, the lock and the stone mark, hand-written inline SVG.
- Do not draw a mascot. The Caretaker is text and a lantern icon only.
- Do not change anything in `src/lib/`.

## Imports
- Functions (`parseAlerts`, `detectHauntings`, `formatNaira`) come from `src/lib/index.ts`.
- Types come from `import type { DebitRecord, UnparseableMessage, Interval, Haunting, HauntingStatus } from "../lib/types"` (adjust the relative depth to the file). Never use the `@/` alias, because vitest has no alias.
- All imports in `src/ui-logic` and `src/components` are relative.
