import { toastText } from "../ui-logic/copy";
import type { ToastData } from "../ui-logic/useGraveyard";

interface UndoToastProps {
  toast: ToastData | null;
  onUndo: () => void;
}

/** The live region is always rendered so that screen readers announce the text when it appears. */
export function UndoToast({ toast, onUndo }: UndoToastProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center p-3 min-[760px]:p-6"
    >
      {toast ? (
        <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-4 rounded-card border border-grave bg-panel px-4 py-3 min-[760px]:w-auto">
          <p className="text-sm font-semibold leading-snug text-limestone">
            {toastText(toast.name)}
          </p>
          <button
            type="button"
            data-undo-button=""
            onClick={onUndo}
            className="min-h-11 min-w-11 shrink-0 cursor-pointer rounded-control border border-lamp px-4 py-2 text-sm font-semibold text-lamp"
          >
            Undo
          </button>
        </div>
      ) : null}
    </div>
  );
}
