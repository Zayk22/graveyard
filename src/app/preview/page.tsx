"use client";

// TEMPORARY preview page for the core components. It will be deleted in task 15.

import { useEffect, useRef } from "react";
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

  return (
    <main className="min-h-screen bg-dusk">
      <Skyline
        stones={yard.yard.stones}
        selectedId={yard.selectedId}
        onSelect={yard.select}
      />
    </main>
  );
}
