# Requirements Document

## Introduction

Graveyard UI turns the output of the existing core logic (`parseAlerts`, `detectHauntings`, `formatNaira` from `src/lib/index.ts`) into a single-page experience. A person pastes made-up bank debit alerts. The page shows the recurring charges ("hauntings") as a skyline of tombstones, shows the detail in a ledger, lets the person "exorcise" a charge, and keeps the exorcised charges in a graveyard. A charge that keeps charging after it was exorcised "rises" again. Everything runs in the browser. There are no accounts and no network calls with user data.

The visual design is in the Graveyard UI design boards. The vocabulary, tokens, copy and behaviour rules are in `.kiro/steering/graveyard-ui.md` and are binding.

## Glossary

- **Haunting**: a detected recurring charge returned by `detectHauntings`.
- **Stone**: a haunting drawn as a tombstone in the yard.
- **Yard**: the skyline of stones above the ground line.
- **Ledger**: the detail section for the selected stone.
- **Graveyard**: the section below ground listing exorcised hauntings.
- **Exorcise**: mark a haunting as cancelled in this app.
- **Risen**: a haunting that charged again after it was exorcised.
- **Caretaker**: the voice of the app, shown as short lines beside a lantern icon.
- **Reference date**: today's date in UTC as an ISO date string.
- **Kobo**: integer amounts of money. 100 kobo equals NGN 1.

## Requirements

### Requirement 1: First visit and pasting alerts

**User Story:** As a first-time visitor, I want to paste alerts or try sample alerts, so that I see what the app does without any setup.

#### Acceptance Criteria

1. WHEN there is no stored alert text, THE app SHALL show the first-visit screen with a labelled textarea, a "Find hauntings" button, a "Try with made-up alerts" button, the privacy note, the list of readable alert shapes, and the Caretaker line "Nothing here yet. Paste a few alerts and I will see what is lurking."
2. WHEN the person selects "Try with made-up alerts", THE app SHALL fill the app with generated made-up alerts relative to the Reference date and a seeded graveyard, and SHALL run detection.
3. WHEN the person submits empty or whitespace-only text, THE app SHALL show the inline message "Paste at least one alert." and SHALL NOT run detection.
4. WHEN the person submits non-empty text, THE app SHALL call `parseAlerts` and `detectHauntings` with the Reference date and SHALL render the result.
5. WHEN results are shown, THE header SHALL offer a "Paste more alerts" button that returns to the paste form with the stored text still in the textarea.
6. THE app SHALL show the footer "Made-up sample data. Everything stays in this browser: no bank login, no account."

### Requirement 2: Headline, totals and the Caretaker line

**User Story:** As a person with recurring charges, I want one clear number for what they cost, so that I know why it matters.

#### Acceptance Criteria

1. THE monthly total SHALL be the sum of `estimatedMonthlyCost` over hauntings that are active or risen. Lapsed and buried hauntings SHALL NOT be counted.
2. THE yearly total SHALL equal the monthly total in kobo multiplied by 12, as an integer.
3. THE headline SHALL read "You are haunted for {monthly} a month." with the amount from `formatNaira`.
4. WHEN there are no active or risen hauntings, THE headline SHALL read "Nothing is haunting you." and the yearly line SHALL be omitted.
5. THE sub line SHALL read "That is {yearly} a year, across {count word} charges." where the count word is spelled out for 1 to 10 and digits above 10, and "charge" is singular for one (the sub line then reads "across one charge").
6. WHEN at least one haunting is lapsed, THE sub line SHALL add "One has gone quiet and is not counted." for one, or "{Count word} have gone quiet and are not counted." for several.
7. WHEN at least one haunting is risen, THE Caretaker hero line SHALL be the risen variant defined in the steering file. Otherwise it SHALL be the plain variant.

### Requirement 3: The yard of stones

**User Story:** As a person, I want each recurring charge drawn as a stone whose size and window show its cost and status, so that I can read the picture at a glance.

#### Acceptance Criteria

1. THE yard SHALL show one stone per haunting that is active, lapsed or risen, in the order returned by `detectHauntings`.
2. EACH stone SHALL show a window, the display name, the typical monthly cost from `formatNaira`, and the billing line ("a month", or "a month, billed {typical amount} every week" or "every year").
3. THE stone height in pixels SHALL equal 232 plus (its monthly kobo divided by the largest monthly kobo over all stones drawn in the yard, active, lapsed and risen) times 170, rounded.
4. THE window SHALL be lit (lamp) for active, dark for lapsed, and zobo for risen.
5. A lapsed stone SHALL be grey and SHALL show "Went quiet {D Mon}", using the haunting's `nextExpectedDate`. A risen stone SHALL show the badge "It came back".
6. EACH stone SHALL be a real button with `aria-pressed` reflecting selection, reachable and operable by keyboard, with a visible focus ring.
7. WHEN a stone is selected, THE ledger and exorcise panel SHALL show that haunting. THE first stone SHALL be selected by default.
8. THE stones SHALL use three shape variants by index.
9. ON first render, THE stones SHALL rise once, staggered. WHEN `prefers-reduced-motion` is set, THE stones SHALL appear without motion.

### Requirement 4: The ledger

**User Story:** As a person, I want to see every charge behind a stone, so that I can check the pattern is real.

#### Acceptance Criteria

1. THE ledger SHALL show the heading "Charges behind {name}", the epitaph, a plain factual summary, and one row per source charge in date order.
2. THE epitaph SHALL come from the pure epitaph function and the exact templates in the steering file. IT SHALL NOT be typed per haunting.
3. THE summary SHALL state the charge count, the typical amount, and for each charge outside the tolerance that "One charge was different and is left out of the pattern". A charge is outside tolerance when its amount differs from the typical amount by more than 10%, using integer arithmetic.
4. EACH row SHALL show a UTC date as "D Mon YYYY", an optional note, and the amount from `formatNaira`.
5. A row for an out-of-tolerance charge SHALL carry the note "Different amount, left out of the pattern".
6. THE ledger SHALL end with a dashed row "Expected next, not charged yet" showing `nextExpectedDate` and the typical amount. For a lapsed haunting the note SHALL read "Expected, but never charged".
7. FOR a risen haunting, THE ledger SHALL show a marker row "You exorcised it here" on the exorcise date, and the first charge after it SHALL carry the note "Charged after you exorcised it" with a zobo-text note colour and a zobo edge.

### Requirement 5: Exorcise

**User Story:** As a person, I want to exorcise a charge with a deliberate gesture and undo it, so that I cannot do it by accident.

#### Acceptance Criteria

1. THE exorcise panel SHALL show the exorcise title, the Caretaker body from the steering file, the yearly line "You would stop paying about {yearly} a year.", and a "Hold to exorcise" button.
2. WHILE the person holds the button by pointer or touch, THE button SHALL show a filling progress bar. WHEN the hold reaches 1000 ms, THE app SHALL exorcise the haunting. IF the person releases before 1000 ms, THE progress SHALL reset and nothing SHALL change.
3. WHEN the person presses Enter or Space on the button, THE app SHALL open a native confirm dialog titled "Exorcise {name}?" with "Exorcise" and "Cancel" buttons, and SHALL exorcise only after "Exorcise" is chosen.
4. ON exorcise, THE app SHALL store an exorcised record with the haunting id, display name, the Reference date as `exorcisedOn`, the monthly kobo, the sum of source charges up to and including that date, and the charge count up to that date.
5. ON exorcise, THE stone SHALL sink below the ground line and be removed from the yard, and THE headline totals SHALL update. WHEN `prefers-reduced-motion` is set, THE stone SHALL be removed with no motion.
6. ON exorcise, THE app SHALL show a toast "{name} is in the graveyard. Cancel it with them too." with an "Undo" button. THE toast SHALL be announced with `aria-live="polite"` and SHALL stay for 8 seconds.
7. WHEN the person selects "Undo", THE exorcised record SHALL be restored to its previous state and the stone SHALL return.
8. WHEN the haunting is risen, THE exorcise action SHALL replace the stored record's `exorcisedOn` with the Reference date.

### Requirement 6: The graveyard

**User Story:** As a person, I want a record of what I have stopped, so that I can see the savings.

#### Acceptance Criteria

1. THE graveyard SHALL list a card for each exorcised record that is buried. A record is buried when its haunting is not currently detected, or when the detected `lastChargeDate` is on or before `exorcisedOn`.
2. EACH card SHALL show the name, "Exorcised {D Mon YYYY}", "Was {monthly} a month", and the buried epitaph "Took {paid} in {n} charges. Takes nothing now."
3. THE graveyard SHALL show the tally: "You stopped {monthly stopped} a month. Before you did, they took {total paid}. That is {yearly kept} a year you keep." where yearly kept is monthly stopped times 12.
4. WHEN there are no buried records, THE graveyard SHALL show "The graveyard is empty. Exorcise a charge and it sinks down here, with a record of what it cost you."

### Requirement 7: Risen hauntings

**User Story:** As a person, I want to know when a cancelled charge keeps charging me, so that I can chase it.

#### Acceptance Criteria

1. WHEN a haunting has an exorcised record and its `lastChargeDate` is after `exorcisedOn`, THE haunting SHALL be classified as risen.
2. A risen haunting SHALL appear in the yard (zobo window, "It came back" badge), SHALL be removed from the graveyard, and SHALL count in the monthly total.
3. THE epitaph for a risen haunting SHALL state the number of days between `exorcisedOn` and the first charge after it.
4. THE classification SHALL be a pure function. EVERY detected haunting SHALL be classified as exactly one of active, lapsed, risen or buried.

### Requirement 8: Unreadable lines

**User Story:** As a person, I want to know which pasted lines could not be read and why, so that I can fix them.

#### Acceptance Criteria

1. WHEN `parseAlerts` returns unparseable messages, THE app SHALL show the heading "{n} alerts could not be read" ("1 alert could not be read" for one), the Caretaker line from the steering file, and a row per message with "Line {n}", the plain reason, and the first 120 characters of the text.
2. THE plain reason SHALL come from the reason mapping in the steering file. FOR any reason not in the mapping, THE app SHALL show "Something went wrong. Try again."
3. THE app SHALL never show raw internal error text.
4. WHEN there are none, THE section SHALL NOT be shown.
5. WHEN `parseAlerts` returns a whole-input error (a single unparseable entry with reason "input too large" or "invalid reference date" and empty `rawText`), THE section SHALL show only the Caretaker line and the plain reason, without the count heading, "Line 1" or an excerpt.

### Requirement 9: Persistence

**User Story:** As a returning person, I want my alerts and exorcised charges remembered on this device.

#### Acceptance Criteria

1. THE app SHALL store `{ version: 1, alertsText, exorcised }` as JSON in localStorage under the key "graveyard:v1" after each change.
2. EVERY read and write of storage SHALL be inside try/catch. WHEN storage is unavailable, THE app SHALL work for the session without it.
3. WHEN the stored value is missing, malformed, or has another version, THE app SHALL treat it as empty and SHALL NOT throw.
4. ON load with stored text, THE app SHALL re-run detection with today's Reference date.

### Requirement 10: Reference date and dates

**User Story:** As a person in any time zone, I want dates to be correct, so that an evening charge never lands on the wrong day.

#### Acceptance Criteria

1. THE Reference date SHALL be computed in one function from the current instant in UTC and passed to every call that needs it.
2. ALL displayed dates SHALL be formatted from ISO date strings with UTC day arithmetic as "D Mon YYYY" (day without leading zero, English month abbreviation). THE app SHALL NOT use local-time date functions.
3. THE number of days between two ISO dates SHALL be computed with UTC day numbers.

### Requirement 11: Made-up sample alerts

**User Story:** As a judge or a first-time visitor, I want realistic sample data that is never stale.

#### Acceptance Criteria

1. GIVEN any Reference date, THE sample generator SHALL return alert text and seeded exorcised records such that `detectHauntings` yields exactly: FableFit Gym (monthly, active, with one out-of-tolerance charge), NeonBites Delivery (weekly, active), GhostRide Premium (monthly, active), MoonLit TV (monthly, risen), ZapTunes Streaming (monthly, active), OldMoon VPN (monthly, lapsed), GrimVault Backup (yearly, active).
2. THE text SHALL use the three readable alert shapes, one credit alert that is skipped, and two unreadable lines (one USD alert, one non-alert line).
3. THE seeded graveyard SHALL contain "Hex Gaming Pass" and "CryptNote" records that are not present in the alerts.
4. ALL amounts SHALL be made-up integer kobo.

### Requirement 12: Visual system, responsiveness and accessibility

**User Story:** As any visitor on any device, I want a readable, accessible page.

#### Acceptance Criteria

1. THE app SHALL use the design tokens and fonts from the steering file, defined once.
2. THE layout SHALL work with no horizontal page scroll at 360, 390, 768 and 1280 pixels wide. THE stone row MAY scroll sideways inside its own box.
3. EVERY interactive control SHALL have a minimum 44 pixel target and a visible focus ring.
4. EVERY text and background pair used SHALL have a contrast ratio of at least 4.5:1, and a unit test SHALL assert it.
5. THE app SHALL use only two motions (stones rise on load, stone sinks on exorcise) and SHALL honour `prefers-reduced-motion`.
6. THE only icons SHALL be the lantern, the lock and the stone mark, as inline SVG.

### Requirement 13: Privacy

**User Story:** As a person, I want my pasted text to stay on my device.

#### Acceptance Criteria

1. THE app SHALL NOT send pasted text or any derived data over the network.
2. THE app SHALL NOT use analytics, cookies or third-party scripts. Fonts SHALL load through `next/font`.
