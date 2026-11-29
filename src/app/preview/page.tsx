"use client";

// TEMPORARY preview page for the core components. It will be deleted in task 15.

import { useEffect, useRef, useState } from "react";
import type { Haunting } from "../../lib/types";
import { ExorcisePanel } from "../../components/ExorcisePanel";
import { Header } from "../../components/Header";
import { Hero } from "../../components/Hero";
import { Ledger } from "../../components/Ledger";
import { Skyline } from "../../components/Skyline";
import { UndoToast } from "../../components/UndoToast";
import { useGraveyard } from "../../ui-logic/useGraveyard";

const SINK_MS = 600;

export default function PreviewPage() {
  const yard = useGraveyard();
  const { status, trySample, exorcise } = yard;
  const seeded = useRef(false);
  const [sinkingId, setSinkingId] = useState<string | null>(null);
  const sinkingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exorciseRef = useRef(exorcise);

  useEffect(() => {
    exorciseRef.current = exorcise;
  }, [exorcise]);

  useEffect(() => {
    if (status === "paste" && !seeded.current) {
      seeded.current = true;
      trySample();
    }
  }, [status, trySample]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  function handleExorcise(haunting: Haunting) {
    if (sinkingRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      exorcise(haunting);
      return;
    }
    sinkingRef.current = true;
    setSinkingId(haunting.id);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      exorciseRef.current(haunting);
      sinkingRef.current = false;
      setSinkingId(null);
    }, SINK_MS);
  }

  if (status === "loading") {
    return <main className="min-h-screen bg-dusk" />;
  }

  const selected = yard.yard.stones.find(
    (s) => s.haunting.id === yard.selectedId,
  );

  return (
    <main className="min-h-screen bg-dusk pb-24">
      <Header onReopenPaste={yard.reopenPaste} />
      <Hero totals={yard.yard.totals} />
      <Skyline
        stones={yard.yard.stones}
        selectedId={yard.selectedId}
        onSelect={yard.select}
        sinkingId={sinkingId}
      />
      {selected ? (
        <div className="bg-soil min-[760px]:grid min-[760px]:grid-cols-[minmax(0,1fr)_340px] min-[760px]:items-start min-[760px]:gap-6 min-[760px]:pr-8">
          <Ledger stone={selected} />
          <div className="px-4 pb-8 min-[760px]:px-0 min-[760px]:py-8">
            <ExorcisePanel
              key={selected.haunting.id}
              stone={selected}
              onExorcise={handleExorcise}
              busy={sinkingId !== null}
            />
          </div>
        </div>
      ) : null}
      <UndoToast toast={yard.toast} onUndo={yard.undo} />
    </main>
  );
}
