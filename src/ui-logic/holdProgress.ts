export const HOLD_MS = 1000;

/** Progress of a press-and-hold, clamped to 0..1. Pure function of elapsed time. */
export function holdProgress(elapsedMs: number, holdMs: number = HOLD_MS): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return elapsedMs === Infinity ? 1 : 0;
  }
  if (!(holdMs > 0)) return 1;
  if (elapsedMs >= holdMs) return 1;
  return elapsedMs / holdMs;
}
