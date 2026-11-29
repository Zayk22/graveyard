import { formatNaira } from "../lib/index";
import { GRAVEYARD_EMPTY_LINE } from "../ui-logic/copy";
import { formatDay } from "../ui-logic/dates";
import { buriedEpitaph } from "../ui-logic/epitaph";
import type { ExorcisedRecord, YardView } from "../ui-logic/types";

interface GraveyardSectionProps {
  /** Buried records, most recent first (YardView.buried). */
  records: ExorcisedRecord[];
  /** YardView.buriedTotals. */
  totals: YardView["buriedTotals"];
}

export function GraveyardSection({ records, totals }: GraveyardSectionProps) {
  return (
    <section
      aria-labelledby="graveyard-heading"
      className="bg-soil px-4 py-10 max-sm:px-5 min-[760px]:px-8"
    >
      <h2
        id="graveyard-heading"
        className="font-heading text-2xl text-limestone min-[760px]:text-3xl"
      >
        The graveyard
      </h2>
      {records.length === 0 ? (
        <p className="mt-3 max-w-2xl text-sm text-fog">{GRAVEYARD_EMPTY_LINE}</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-fog">
            Charges you have exorcised. They stay here as a record.
          </p>
          <p className="num mt-3 max-w-3xl text-base text-limestone">
            You stopped <strong>{formatNaira(totals.monthlyKobo)}</strong> a
            month. Before you did, they took{" "}
            <strong>{formatNaira(totals.paidKobo)}</strong>. That is{" "}
            <strong>{formatNaira(totals.yearlyKobo)}</strong> a year you keep.
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-4 min-[640px]:grid-cols-2">
            {records.map((rec) => (
              <li
                key={rec.id}
                className="rounded-card border-b-2 border-moss bg-panel p-4"
              >
                <h3 className="font-heading text-lg text-limestone">
                  {rec.displayName}
                </h3>
                <p className="num mt-1 text-xs text-fog">
                  Exorcised {formatDay(rec.exorcisedOn, true)}
                </p>
                <p className="num mt-3 text-sm text-limestone">
                  Was {formatNaira(rec.monthlyKobo)} a month
                </p>
                <p className="num mt-1 text-sm text-fog">{buriedEpitaph(rec)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
