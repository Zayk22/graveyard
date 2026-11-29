import { formatNaira } from "../lib/index";
import { ledgerSummary } from "../ui-logic/copy";
import { formatDay } from "../ui-logic/dates";
import { epitaph } from "../ui-logic/epitaph";
import type { StoneView } from "../ui-logic/types";
import { isOutsideTolerance } from "../ui-logic/yard";

// Below 640px each row is a two-line grid (date | amount, then note).
// Explicit ARIA roles keep table semantics when display is overridden.
const ROW =
  "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-t border-grave py-3 sm:table-row";
const DATE_CELL = "order-1 min-w-0 sm:table-cell sm:py-3 sm:pr-3";
const AMOUNT_CELL =
  "order-2 min-w-0 text-right sm:table-cell sm:py-3 sm:text-right";
const NOTE_CELL =
  "order-3 col-span-2 mt-1 min-w-0 max-sm:empty:hidden sm:table-cell sm:mt-0 sm:py-3 sm:pr-3";

interface LedgerProps {
  stone: StoneView;
}

export function Ledger({ stone }: LedgerProps) {
  const { haunting: h, state, exorcisedOn } = stone;
  const risen = state === "risen" && exorcisedOn !== undefined;
  // A risen stone keeps its normal epitaph; the risen note is shown separately.
  const mainEpitaph = epitaph(h, risen ? "active" : state);
  const risenNote = risen ? epitaph(h, "risen", exorcisedOn) : null;
  const nextNote =
    state === "lapsed"
      ? "Expected, but never charged"
      : "Expected next, not charged yet";

  return (
    <section
      aria-labelledby="ledger-heading"
      className="bg-soil px-4 py-8 max-sm:px-5 min-[760px]:px-8"
    >
      <h2
        id="ledger-heading"
        className="font-heading text-[22px] leading-snug text-limestone"
      >
        Charges behind {h.displayName}
      </h2>
      <p className="num mt-2 max-w-2xl font-heading text-lg leading-snug text-lamp">
        {mainEpitaph}
      </p>
      {risenNote !== null && (
        <p className="num mt-2 max-w-2xl text-sm text-zobo-text">{risenNote}</p>
      )}
      <p className="num mt-2 max-w-2xl text-sm text-fog">{ledgerSummary(h)}</p>

      <table className="mt-5 w-full max-w-3xl border-collapse text-sm">
        <caption className="sr-only">
          Source charges for {h.displayName}
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Note</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {h.sourceCharges.map((c, i) => {
            const odd = isOutsideTolerance(c.amount, h.typicalAmount);
            return (
              <tr
                key={`${c.date}-${i}`}
                role="row"
                className={ROW}
              >
                <td
                  role="cell"
                  className={`num whitespace-nowrap text-fog ${DATE_CELL}`}
                >
                  {formatDay(c.date)}
                </td>
                <td
                  role="cell"
                  className={`break-words text-xs italic text-fog ${NOTE_CELL}`}
                >
                  {odd ? "Different amount, left out of the pattern" : ""}
                </td>
                <td
                  role="cell"
                  className={`num whitespace-nowrap font-semibold text-limestone ${AMOUNT_CELL}`}
                >
                  {formatNaira(c.amount)}
                </td>
              </tr>
            );
          })}
          <tr
            role="row"
            className={`${ROW} border-dashed border-lamp text-lamp`}
          >
            <td role="cell" className={`num whitespace-nowrap ${DATE_CELL}`}>
              {formatDay(h.nextExpectedDate)}
            </td>
            <td
              role="cell"
              className={`break-words text-xs italic ${NOTE_CELL}`}
            >
              {nextNote}
            </td>
            <td
              role="cell"
              className={`num whitespace-nowrap font-semibold ${AMOUNT_CELL}`}
            >
              {formatNaira(h.typicalAmount)}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
