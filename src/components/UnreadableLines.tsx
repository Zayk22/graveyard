import type { UnparseableMessage } from "../lib/types";
import { unreadableLine } from "../ui-logic/copy";
import { isWholeInputError, reasonText } from "../ui-logic/reasons";
import { Caretaker } from "./Caretaker";

interface UnreadableLinesProps {
  unparseable: UnparseableMessage[];
}

export function UnreadableLines({ unparseable }: UnreadableLinesProps) {
  if (unparseable.length === 0) return null;

  const whole = unparseable.find(isWholeInputError);
  if (whole) {
    return (
      <section
        aria-label="Unreadable lines"
        className="px-4 py-8 max-sm:px-5 min-[760px]:px-8"
      >
        <p role="alert" className="max-w-2xl text-base font-bold text-limestone">
          {reasonText(whole.reason)}
        </p>
      </section>
    );
  }

  const n = unparseable.length;
  return (
    <section
      aria-labelledby="unreadable-heading"
      className="px-4 py-8 max-sm:px-5 min-[760px]:px-8"
    >
      <h2
        id="unreadable-heading"
        className="num font-heading text-xl text-limestone"
      >
        {n === 1 ? "1 alert could not be read" : `${n} alerts could not be read`}
      </h2>
      <Caretaker className="mt-3 max-w-2xl">{unreadableLine(n)}</Caretaker>
      <ul className="mt-5 max-w-3xl divide-y divide-grave border-y border-grave">
        {unparseable.map((u, i) => (
          <li
            key={`${u.lineNumber}-${i}`}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 py-3"
          >
            <span className="num text-xs text-fog">Line {u.lineNumber}</span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-limestone">
                {reasonText(u.reason)}
              </p>
              <p className="mt-1 break-words text-xs text-fog">{u.rawText}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
