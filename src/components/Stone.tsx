import type { CSSProperties } from "react";
import { formatNaira } from "../lib/index";
import { billingLine } from "../ui-logic/copy";
import { formatDay } from "../ui-logic/dates";
import type { StoneView } from "../ui-logic/types";

interface StoneProps {
  stone: StoneView;
  selected: boolean;
  onSelect: (id: string) => void;
  /** Position in the yard. Picks the arch shape (index % 3). */
  index: number;
  style?: CSSProperties;
}

/** Three arch variants: round, flat-topped and tall oval. */
const ARCH_RADII = [
  "96px 96px 6px 6px",
  "44px 44px 6px 6px",
  "100px 100px 4px 4px / 80px 80px 4px 4px",
] as const;

const INNER_SHADE =
  "inset 0 -28px 32px -20px color-mix(in srgb, var(--stone-ink) 35%, transparent), inset 0 10px 18px -12px color-mix(in srgb, var(--limestone) 60%, transparent)";

function quietDay(iso: string): string {
  try {
    return formatDay(iso, false);
  } catch {
    return "";
  }
}

const STATE_WORD = {
  active: "active",
  lapsed: "gone quiet, not counted",
  risen: "came back after it was exorcised",
} as const;

export function Stone({ stone, selected, onSelect, index, style }: StoneProps) {
  const { haunting, state, heightPx } = stone;
  const lapsed = state === "lapsed";
  const risen = state === "risen";

  const cost = formatNaira(haunting.estimatedMonthlyCost);
  const billing = billingLine(haunting);
  const quiet = lapsed ? quietDay(haunting.nextExpectedDate) : "";
  const label = `${haunting.displayName}, ${cost} ${billing}, ${STATE_WORD[state]}`;

  const windowClass = lapsed
    ? "bg-soil"
    : risen
      ? "bg-zobo shadow-[0_0_18px_var(--zobo)]"
      : "bg-lamp shadow-[0_0_18px_var(--lamp)]";

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      data-stone-id={haunting.id}
      onClick={() => onSelect(haunting.id)}
      className={`stone flex w-full min-h-11 cursor-pointer flex-col items-center px-3 pt-9 pb-4 text-center text-stone-ink ${
        lapsed ? "bg-[color-mix(in_srgb,var(--limestone)_70%,var(--soil))]" : "bg-limestone"
      }`}
      style={{
        height: heightPx,
        borderRadius: ARCH_RADII[index % 3],
        boxShadow: `var(--stone-ring, 0 0 0 0 transparent), ${INNER_SHADE}`,
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        className={`mb-3 block h-12 w-8 shrink-0 rounded-t-full rounded-b-[2px] ${windowClass}`}
      />
      <span className="font-heading text-lg leading-tight wrap-break-word sm:text-base">
        {haunting.displayName}
      </span>
      <span className="num mt-2 whitespace-nowrap text-xl font-semibold leading-none sm:text-lg">{cost}</span>
      <span className="mt-1 text-sm leading-snug sm:text-xs">{billing}</span>
      {risen && (
        <span className="mt-2 rounded-pill bg-stone-ink px-2.5 py-0.5 text-xs font-semibold text-zobo-text">
          It came back
        </span>
      )}
      {lapsed && quiet !== "" && (
        <span className="mt-2 text-sm italic sm:text-xs">Went quiet {quiet}</span>
      )}
    </button>
  );
}
