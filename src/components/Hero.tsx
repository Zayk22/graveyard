import type { ReactNode } from "react";
import { heroCaretaker, headline, subLine } from "../ui-logic/copy";
import type { YardView } from "../ui-logic/types";
import { Caretaker } from "./Caretaker";

interface HeroProps {
  totals: YardView["totals"];
}

function Arch({ fill, stroke }: { fill?: string; stroke?: string }) {
  return (
    <svg
      width="14"
      height="18"
      viewBox="0 0 14 18"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path
        d="M1 17V7a6 6 0 0 1 12 0v10z"
        fill={fill ?? "none"}
        stroke={stroke ?? "none"}
        strokeWidth="1.4"
      />
    </svg>
  );
}

function Bars() {
  return (
    <svg
      width="14"
      height="18"
      viewBox="0 0 14 18"
      aria-hidden="true"
      focusable="false"
      className="shrink-0 text-limestone"
    >
      <rect x="1" y="9" width="5" height="8" rx="1" fill="currentColor" />
      <rect x="8" y="2" width="5" height="15" rx="1" fill="currentColor" />
    </svg>
  );
}

const LEGEND: { text: string; icon: ReactNode }[] = [
  { text: "Lit window: still charging you", icon: <Arch fill="var(--lamp)" /> },
  {
    text: "Red window: charged again after you exorcised it",
    icon: <Arch fill="var(--zobo)" />,
  },
  {
    text: "Dark window: missed its last charge",
    icon: <Arch fill="var(--soil)" stroke="var(--fog)" />,
  },
  { text: "Taller stone: costs more each month", icon: <Bars /> },
];

export function Hero({ totals }: HeroProps) {
  const sub = subLine(totals);
  const hasStones = totals.activeCount + totals.lapsedCount > 0;
  if (!hasStones) {
    return (
      <section className="px-4 pt-4 pb-2 max-sm:px-5 max-sm:pt-[28px] max-sm:pb-0 min-[760px]:px-8">
        <h1 aria-live="polite" aria-atomic="true" className="max-w-3xl break-words text-balance font-heading text-3xl leading-tight text-limestone max-sm:text-[30px] max-sm:leading-[1.2] min-[760px]:text-5xl">
          <span className="num">{headline(totals)}</span>
        </h1>
      </section>
    );
  }
  return (
    <section className="px-4 pt-4 pb-2 max-sm:px-5 max-sm:pt-[28px] max-sm:pb-[28px] min-[760px]:px-8">
      <h1 aria-live="polite" aria-atomic="true" className="max-w-3xl break-words text-balance font-heading text-3xl leading-tight text-limestone max-sm:text-[30px] max-sm:leading-[1.2] min-[760px]:text-5xl">
        <span className="num">{headline(totals).replace("NGN ", "NGN\u00A0")}</span>
      </h1>
      {sub !== null && (
        <p className="num mt-3 max-w-2xl text-sm text-fog max-sm:mt-[14px] max-sm:text-[15px] max-sm:leading-[1.5]">
          {sub}
        </p>
      )}
      <Caretaker className="mt-4 max-w-2xl max-sm:mt-[16px] max-sm:text-base!">
        {heroCaretaker(totals)}
      </Caretaker>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-fog max-sm:hidden">
        {LEGEND.map((item) => (
          <li key={item.text} className="flex items-center gap-2">
            {item.icon}
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
