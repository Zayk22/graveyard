import type { StoneView } from "../ui-logic/types";
import { Stone } from "./Stone";

interface SkylineProps {
  stones: StoneView[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Id of the stone that is sinking after an exorcise, if any. */
  sinkingId?: string | null;
}

const RISE_STAGGER_MS = 70;
const SWIPE_LABEL = "Swipe for more";

export function Skyline({ stones, selectedId, onSelect, sinkingId = null }: SkylineProps) {
  const empty = stones.length === 0;
  return (
    <div className={empty ? "relative flex min-h-60 flex-col" : "relative"}>
      {/* Moon: decorative, hidden below 760px. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-10 hidden h-16 w-16 rounded-full bg-[color-mix(in_srgb,var(--limestone)_70%,var(--lamp))] shadow-[0_0_80px_24px_color-mix(in_srgb,var(--lamp)_22%,transparent)] min-[760px]:block"
      />
      {!empty && (
        <p className="relative mb-0 px-5 text-right text-xs text-fog sm:hidden">
          {SWIPE_LABEL}
        </p>
      )}
      <div
        role="group"
        aria-label="Stones"
        className={`overflow-x-auto overflow-y-hidden pt-8 ${
          empty ? "max-sm:pt-1 flex flex-1 flex-col justify-end" : "max-sm:pt-2 max-sm:pb-2"
        }`}
      >
        <div className="w-full min-w-min">
        <div
          className={`relative flex items-end gap-4 px-4 pt-6 max-sm:px-5 min-[760px]:px-8 ${
            empty ? "max-sm:pt-2" : "max-sm:pt-0"
          }`}
        >
          {/* Fog: a soft vertical gradient, transparent at the top, faint at the ground line. */}
          {!empty && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-40 bg-[linear-gradient(to_bottom,transparent,color-mix(in_srgb,var(--fog)_14%,transparent))]"
            />
          )}
          {stones.map((stone, i) => (
            <div
              key={stone.haunting.id}
              className={`${
                stone.haunting.id === sinkingId ? "sink" : "rise"
              } relative min-w-37 max-w-50 flex-[1_1_0%] max-[759px]:min-w-47.5`}
              style={{ animationDelay: `${i * RISE_STAGGER_MS}ms` }}
            >
              <Stone
                stone={stone}
                index={i}
                selected={stone.haunting.id === selectedId}
                onSelect={onSelect}
              />
            </div>
          ))}
        </div>
        {/* Ground line. */}
        <div aria-hidden="true">
          <div className="h-1.5 bg-moss" />
          <div className="h-1.5 bg-moss opacity-40" />
          <div className="h-1 bg-moss opacity-20" />
        </div>
        </div>
      </div>
    </div>
  );
}
