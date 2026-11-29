"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { holdProgress } from "../ui-logic/holdProgress";

interface HoldButtonProps {
  /** Called exactly once per completed hold. */
  onComplete: () => void;
  /** Called when Enter or Space is pressed. The caller opens the confirm dialog. */
  onRequestConfirm: () => void;
  label?: string;
  /** Ignores all input. */
  disabled?: boolean;
}

export function HoldButton({
  onComplete,
  onRequestConfirm,
  label = "Hold to exorcise",
  disabled = false,
}: HoldButtonProps) {
  const [progress, setProgress] = useState(0);
  const frameRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const stopLoop = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  useEffect(() => stopLoop, [stopLoop]);

  const cancel = useCallback(() => {
    stopLoop();
    doneRef.current = false;
    setProgress(0);
  }, [stopLoop]);

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    if (disabled || e.button !== 0 || frameRef.current !== null) return;
    doneRef.current = false;
    const start = performance.now();
    const step = (now: number) => {
      const p = holdProgress(now - start);
      setProgress(p);
      if (p >= 1) {
        frameRef.current = null;
        if (!doneRef.current) {
          doneRef.current = true;
          onCompleteRef.current();
        }
        return;
      }
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!disabled && !e.repeat) onRequestConfirm();
    }
  }

  function onKeyUp(e: KeyboardEvent<HTMLButtonElement>) {
    // Stops the browser from turning Space keyup into a click.
    if (e.key === " ") e.preventDefault();
  }

  return (
    <button
      type="button"
      aria-disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onClick={(e) => e.preventDefault()}
      className="relative min-h-11 min-w-11 w-full cursor-pointer select-none overflow-hidden rounded-control bg-zobo px-4 py-3 text-base font-bold text-white [-webkit-touch-callout:none] [touch-action:none] aria-disabled:cursor-default"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left bg-[color-mix(in_srgb,var(--zobo)_55%,var(--soil))]"
        style={{ transform: `scaleX(${progress})` }}
      />
      <span className="relative">{label}</span>
    </button>
  );
}
