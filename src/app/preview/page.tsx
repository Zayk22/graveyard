"use client";

// TEMPORARY preview page for the core components. It will be deleted in task 15.

import { useEffect, useRef } from "react";
import { Header } from "../../components/Header";
import { Hero } from "../../components/Hero";
import { Ledger } from "../../components/Ledger";
import { Skyline } from "../../components/Skyline";
import { useGraveyard } from "../../ui-logic/useGraveyard";

export default function PreviewPage() {
  const yard = useGraveyard();
  const { status, trySample } = yard;
  const seeded = useRef(false);

  useEffect(() => {
    if (status === "paste" && !seeded.current) {
      seeded.current = true;
      trySample();
    }
  }, [status, trySample]);

  if (status === "loading") {
    return <main className="min-h-screen bg-dusk" />;
  }

  const selected = yard.yard.stones.find(
    (s) => s.haunting.id === yard.selectedId,
  );

  return (
    <main className="min-h-screen bg-dusk">
      <Header onReopenPaste={yard.reopenPaste} />
      <Hero totals={yard.yard.totals} />
      <Skyline
        stones={yard.yard.stones}
        selectedId={yard.selectedId}
        onSelect={yard.select}
      />
      {selected ? <Ledger stone={selected} /> : null}
    </main>
  );
}
