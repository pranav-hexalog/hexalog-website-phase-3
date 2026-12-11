/**
 * Scroll timeline shared by the DOM overlay (HexalogWayFlight) and the
 * Three.js scene. Pure functions only — no `three` import — so this module
 * stays in the initial bundle cheaply.
 *
 * Ported from prototypes/04-hexalog-way-clear-view.html.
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

/**
 * Scroll windows for the four step cards. The camera settles in the cockpit
 * at p = .28, so the first card arrives at .29 (these are the values the
 * Clear View prototype actually uses; the README's [.2,.4]… set belongs to
 * the earlier versions without the orbit intro).
 */
export const STEPS: ReadonlyArray<readonly [number, number]> = [
  [0.29, 0.45],
  [0.45, 0.61],
  [0.61, 0.77],
  [0.77, 1.01],
];

/* -------------------------------------------------------------------------- */
/* Guided-scroll rest points                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Progress values the page eases to when the user stops scrolling inside the
 * section: intro title fully shown, the cockpit view, then the middle of each
 * card's fully visible hold (a card is fully opaque from a0+.035 to b0-.035;
 * the last card from .805 to the end).
 */
export const REST_POINTS: readonly number[] = [
  0.03, // title "The Hexalog Way" over the runway
  0.27, // camera settled in the cockpit, before the first card
  ...STEPS.map(([a, b], i) => (i < STEPS.length - 1 ? (a + 0.035 + b - 0.035) / 2 : (a + 0.035 + 1) / 2)),
];
/** No snapping while p is inside the first/last 10%: users enter and leave freely. */
export const SNAP_MIN = 0.1;
export const SNAP_MAX = 0.9;

export function nearestRest(p: number): number {
  let best = REST_POINTS[0];
  for (const r of REST_POINTS) if (Math.abs(r - p) < Math.abs(best - p)) best = r;
  return best;
}

export type CardState = { opacity: number; y: number; scale: number; progress: number };

export type OverlayState = {
  titleOpacity: number;
  titleY: number;
  hintOpacity: number;
  hudOpacity: number;
  cards: CardState[];
  /** index of the most visible card */
  active: number;
};

export function overlayAt(p: number): OverlayState {
  const to = 1 - ss(seg(p, 0.06, 0.12));
  let active = 0;
  let best = -1;
  const cards = STEPS.map(([a0, b0], i): CardState => {
    const inn = ss(seg(p, a0 - 0.01, a0 + 0.035));
    const out = i < STEPS.length - 1 ? ss(seg(p, b0 - 0.035, b0)) : 0;
    const o = inn * (1 - out);
    if (o > best) {
      best = o;
      active = i;
    }
    return {
      opacity: o,
      y: lerp(34, 0, inn) - 44 * out,
      scale: lerp(0.86, 1, inn) * lerp(1, 1.12, out),
      progress: seg(p, a0, Math.min(b0, 0.95)),
    };
  });
  return {
    titleOpacity: to,
    titleY: -40 * (1 - to),
    hintOpacity: 1 - ss(seg(p, 0, 0.035)),
    hudOpacity: ss(seg(p, 0.28, 0.32)),
    cards,
    active,
  };
}
