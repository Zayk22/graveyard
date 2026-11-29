import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { detectHauntings, parseAlerts } from "../lib/index";
import type { Haunting, UnparseableMessage } from "../lib/types";
import { todayUtcIso } from "./dates";
import { isWholeInputError } from "./reasons";
import { generateSample } from "./sampleAlerts";
import { loadState, saveState } from "./storage";
import type { StoredState, YardView } from "./types";
import { applyExorcise, buildYard, undoExorcise } from "./yard";

export const UNDO_WINDOW_MS = 8000;
export const EMPTY_PASTE_MESSAGE = "Paste at least one alert.";

/**
 * loading: before mount, nothing read yet (render a neutral shell).
 * paste: no stored text, or the person reopened the paste form.
 * ready: the yard can be shown.
 */
export type GraveyardStatus = "loading" | "paste" | "ready";

export interface ToastData {
  id: string;
  name: string;
}

export interface GraveyardApi {
  status: GraveyardStatus;
  /** The Reference date. Empty string until mounted. */
  today: string;
  state: StoredState;
  yard: YardView;
  unparseable: UnparseableMessage[];
  /** True when parseAlerts returned a whole-input error (stored text is kept). */
  wholeInputError: boolean;
  /** Inline message for the paste form, or null. */
  pasteError: string | null;
  toast: ToastData | null;
  selectedId: string | null;
  select: (id: string) => void;
  submitText: (text: string) => void;
  trySample: () => void;
  exorcise: (haunting: Haunting) => void;
  undo: () => void;
  reopenPaste: () => void;
  cancelPaste: () => void;
}

const EMPTY_STATE: StoredState = { version: 1, alertsText: "", exorcised: {} };
const EMPTY_YARD: YardView = buildYard([], {});
const NO_UNPARSEABLE: UnparseableMessage[] = [];
const NO_HAUNTINGS: Haunting[] = [];

export function useGraveyard(): GraveyardApi {
  // Neutral first render: no clock, no storage.
  const [mounted, setMounted] = useState(false);
  const [today, setToday] = useState("");
  const [state, setState] = useState<StoredState>(EMPTY_STATE);
  const [pasting, setPasting] = useState(false);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const previousRef = useRef<StoredState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    previousRef.current = null;
    setToast(null);
  }, [clearTimer]);

  // The one place the Reference date is computed, and the one place storage is read.
  useEffect(() => {
    const stored = loadState();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(todayUtcIso());
    if (stored) setState(stored);
    setMounted(true);
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const analysis = useMemo(() => {
    if (!mounted || state.alertsText.trim() === "") {
      return { hauntings: NO_HAUNTINGS, unparseable: NO_UNPARSEABLE };
    }
    const parsed = parseAlerts(state.alertsText, today);
    return {
      hauntings: detectHauntings(parsed.records, today),
      unparseable: parsed.unparseable,
    };
  }, [mounted, state.alertsText, today]);

  const yard = useMemo(
    () => (mounted ? buildYard(analysis.hauntings, state.exorcised) : EMPTY_YARD),
    [mounted, analysis.hauntings, state.exorcised],
  );

  const wholeInputError = analysis.unparseable.some(isWholeInputError);

  const selectedId = useMemo(() => {
    if (yard.stones.length === 0) return null;
    if (pickedId !== null && yard.stones.some((s) => s.haunting.id === pickedId)) {
      return pickedId;
    }
    return yard.stones[0].haunting.id;
  }, [yard, pickedId]);

  const status: GraveyardStatus = !mounted
    ? "loading"
    : pasting || state.alertsText.trim() === ""
      ? "paste"
      : "ready";

  const commit = useCallback((next: StoredState) => {
    setState(next);
    saveState(next);
  }, []);

  const submitText = useCallback(
    (text: string) => {
      if (text.trim() === "") {
        setPasteError(EMPTY_PASTE_MESSAGE);
        return;
      }
      setPasteError(null);
      dismissToast();
      setPickedId(null);
      setPasting(false);
      // Keep existing exorcised records; whole-input errors keep the text so it can be edited.
      commit({ ...state, alertsText: text });
    },
    [state, commit, dismissToast],
  );

  const trySample = useCallback(() => {
    if (today === "") return;
    const sample = generateSample(today);
    setPasteError(null);
    dismissToast();
    setPickedId(null);
    setPasting(false);
    commit({ version: 1, alertsText: sample.text, exorcised: sample.exorcised });
  }, [today, commit, dismissToast]);

  const exorcise = useCallback(
    (haunting: Haunting) => {
      if (today === "") return;
      const previous = state;
      const next = applyExorcise(state, haunting, today);
      clearTimer();
      previousRef.current = previous;
      commit(next);
      setToast({ id: haunting.id, name: haunting.displayName });
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        previousRef.current = null;
        setToast(null);
      }, UNDO_WINDOW_MS);
    },
    [state, today, commit, clearTimer],
  );

  const undo = useCallback(() => {
    const previous = previousRef.current;
    if (!previous) return;
    clearTimer();
    previousRef.current = null;
    setToast(null);
    commit(undoExorcise(state, previous));
  }, [state, commit, clearTimer]);

  const select = useCallback((id: string) => setPickedId(id), []);

  const reopenPaste = useCallback(() => {
    setPasteError(null);
    setPasting(true);
  }, []);

  const cancelPaste = useCallback(() => {
    setPasteError(null);
    setPasting(false);
  }, []);

  return {
    status,
    today,
    state,
    yard,
    unparseable: analysis.unparseable,
    wholeInputError,
    pasteError,
    toast,
    selectedId,
    select,
    submitText,
    trySample,
    exorcise,
    undo,
    reopenPaste,
    cancelPaste,
  };
}
