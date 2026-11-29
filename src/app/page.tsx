"use client";

import { useEffect, useRef, useState } from "react";
import type { Haunting } from "../lib/types";
import { ExorcisePanel } from "../components/ExorcisePanel";
import { GraveyardSection } from "../components/GraveyardSection";
import { Header } from "../components/Header";
import { Hero } from "../components/Hero";
import { Ledger } from "../components/Ledger";
import { PasteForm } from "../components/PasteForm";
import { Skyline } from "../components/Skyline";
import { UndoToast } from "../components/UndoToast";
import { UnreadableLines } from "../components/UnreadableLines";
import { useGraveyard } from "../ui-logic/useGraveyard";

const SINK_MS = 600;

const FOOTER_TEXT =
  "Made-up sample data. Everything stays in this browser: no bank login, no account.";

export default function Home() {
  const yard = useGraveyard();
  const { status, exorcise } = yard;
  const [sinkingId, setSinkingId] = useState<string | null>(null);
  const sinkingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exorciseRef = useRef(exorcise);
  const focusAfterExorciseRef = useRef(false);
  const pendingUndoFocusRef = useRef<string | null>(null);

  useEffect(() => {
    exorciseRef.current = exorcise;
  }, [exorcise]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  // After an exorcise the Hold button unmounts with its stone. Once the toast
  // appears, move focus to the newly selected stone, or to Undo when no stone is left.
  const toastShown = yard.toast !== null;
  useEffect(() => {
    if (!toastShown || !focusAfterExorciseRef.current) return;
    focusAfterExorciseRef.current = false;
    const stone = document.querySelector<HTMLElement>(
      '[role="group"][aria-label="Stones"] button[aria-pressed="true"]',
    );
    const target = stone ?? document.querySelector<HTMLElement>("[data-undo-button]");
    target?.focus();
  }, [toastShown, yard.toast]);

  // After Undo, focus the restored stone, or the main heading if it is not found.
  const stones = yard.yard.stones;
  useEffect(() => {
    const id = pendingUndoFocusRef.current;
    if (id === null || toastShown) return;
    pendingUndoFocusRef.current = null;
    const target = Array.from(
      document.querySelectorAll<HTMLElement>("[data-stone-id]"),
    ).find((el) => el.dataset.stoneId === id);
    if (target) {
      target.focus();
      return;
    }
    const heading = document.querySelector<HTMLElement>("h1");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus();
    }
  }, [stones, toastShown]);

  function handleUndo() {
    pendingUndoFocusRef.current = yard.toast?.id ?? null;
    yard.undo();
  }

  function handleExorcise(haunting: Haunting) {
    if (sinkingRef.current) return;
    focusAfterExorciseRef.current = true;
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

  if (status === "paste") {
    const hasText = yard.state.alertsText.trim() !== "";
    return (
      <main className="min-h-screen overflow-x-clip bg-dusk">
        <Header onReopenPaste={yard.reopenPaste} />
        <PasteForm
          key={hasText ? "reopen" : "first"}
          initialText={yard.state.alertsText}
          onSubmit={yard.submitText}
          onTrySample={yard.trySample}
          onCancel={hasText ? yard.cancelPaste : undefined}
          error={yard.pasteError}
        />
      </main>
    );
  }

  const selected = yard.yard.stones.find(
    (s) => s.haunting.id === yard.selectedId,
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-dusk pb-24">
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
          <div className="px-4 pb-8 max-sm:px-5 min-[760px]:px-0 min-[760px]:py-8">
            <ExorcisePanel
              key={selected.haunting.id}
              stone={selected}
              onExorcise={handleExorcise}
              busy={sinkingId !== null}
            />
          </div>
        </div>
      ) : null}
      <GraveyardSection
        records={yard.yard.buried}
        totals={yard.yard.buriedTotals}
      />
      <UnreadableLines unparseable={yard.unparseable} />
      <footer className="px-4 py-8 text-xs text-fog max-sm:px-5 min-[760px]:px-8">
        {FOOTER_TEXT}
      </footer>
      <UndoToast toast={yard.toast} onUndo={handleUndo} />
    </main>
  );
}
