/**
 * Scroll timeline for "The Hexalog Way" freighter flight, shared by the scene
 * and the section component. Pure functions only (no `three`), so it stays
 * cheap in the initial bundle.
 *
 * Ported from hexalog-immersive-final/prototypes/02-hexalog-way-freighter-v2.html.
 * p ∈ [0, 1] is how far the section has scrolled through its pinned range:
 *   0–.15 takeoff seen from outside · .15–.28 camera flies into the cockpit ·
 *   .29–.9 four step messages on the head-up display · .92 cut to the apron in
 *   Mumbai · .94–.99 cargo door opens, ULD rolls out, arrival panel.
 */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** smoothstep on [0,1] */
export const ss = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
/** normalised position of p inside [a,b], clamped */
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Scroll windows of the four step messages. */
export const STEPS: ReadonlyArray<readonly [number, number]> = [
  [0.29, 0.45],
  [0.45, 0.61],
  [0.61, 0.77],
  [0.77, 1.01],
];

/** The plane is parked on the Mumbai apron from here on. */
export const ARRIVE = 0.92;

/**
 * Rest points the page eases to when scrolling stops: the title over the
 * runway, then each step once its message has fully typed out and its proof
 * line is showing.
 */
export const REST_POINTS: readonly number[] = [0.03, ...STEPS.map(([a]) => a + 0.08)];
/** No guiding in the first/last 10%, so the section can be entered and left freely. */
export const GUIDE_EDGE = 0.1;
