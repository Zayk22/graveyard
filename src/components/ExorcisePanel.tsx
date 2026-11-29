"use client";

import { useRef } from "react";
import { formatNaira } from "../lib/index";
import type { Haunting } from "../lib/types";
import { exorcisePanelLine } from "../ui-logic/copy";
import type { StoneView } from "../ui-logic/types";
import { HoldButton } from "./HoldButton";

interface ExorcisePanelProps {
  stone: StoneView;
  /** Called with the stone's haunting after a completed hold or a confirmed dialog. */
  onExorcise: (haunting: Haunting) => void;
  /** True while the stone is sinking. Input is ignored. */
  busy?: boolean;
}

const DIALOG_BUTTON =
  "min-h-11 min-w-11 cursor-pointer rounded-control px-5 py-2 text-base font-semibold";

export function ExorcisePanel({ stone, onExorcise, busy = false }: ExorcisePanelProps) {
  const { haunting, state } = stone;
  const name = haunting.displayName;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const yearly = haunting.estimatedMonthlyCost * 12;

  function trigger() {
    if (busy) return;
    onExorcise(haunting);
  }

  function requestConfirm() {
    if (busy) return;
    const dialog = dialogRef.current;
    if (dialog && typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (window.confirm(`Exorcise ${name}?`)) trigger();
  }

  function confirm() {
    dialogRef.current?.close();
    trigger();
  }

  return (
    <aside
      aria-labelledby="exorcise-heading"
      className="rounded-card border border-grave bg-panel p-5"
    >
      <h2 id="exorcise-heading" className="font-heading text-[22px] leading-snug text-limestone">
        Exorcise {name}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-fog">
        {exorcisePanelLine(name, state === "risen")}
      </p>
      <p className="num mt-2 text-sm leading-relaxed text-fog">
        You would stop paying about {formatNaira(yearly)} a year.
      </p>
      <div className="mt-5">
        <HoldButton
          onComplete={trigger}
          onRequestConfirm={requestConfirm}
          disabled={busy}
          label={busy ? `Exorcising ${name}` : "Hold to exorcise"}
        />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-fog">
        Hold for one second. Or press Enter and confirm. You can undo it afterwards.
      </p>

      <dialog
        ref={dialogRef}
        aria-labelledby="exorcise-dialog-heading"
        className="m-auto w-[min(92vw,26rem)] rounded-card border border-grave bg-panel p-6 text-limestone backdrop:bg-soil/80"
      >
        <h2 id="exorcise-dialog-heading" className="font-heading text-xl leading-snug">
          Exorcise {name}?
        </h2>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={`${DIALOG_BUTTON} border border-fog text-limestone`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            className={`${DIALOG_BUTTON} bg-zobo text-white`}
          >
            Exorcise
          </button>
        </div>
      </dialog>
    </aside>
  );
}
