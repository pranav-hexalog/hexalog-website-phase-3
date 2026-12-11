/**
 * Route-map timeline, shared by the scene and the scroll "guide" (kept free of
 * `three` so the component can import it without pulling the 3D bundle).
 *
 * Progress p ∈ [0, 1] maps linearly onto the section's scroll range
 * (section height − stage height). Intro: 0 → INTRO_END, then eight equal
 * stage windows (`S8`), as in the prototype.
 */
export const INTRO_END = 0.14;
export const STEP_COUNT = 8;
const W = (1 - INTRO_END) / STEP_COUNT;

export const S8 = Array.from({ length: STEP_COUNT }, (_, i) => [INTRO_END + i * W, INTRO_END + (i + 1) * W] as const);

/** Within a stage window the vehicle moves between these fractions of the window. */
export const LEG_START = 0.06;
export const LEG_END = 0.62;

/** Closing summary ("Hexalog makes it all possible") fades in over this range. */
export const END_START = 0.955;
export const END_END = 0.99;

/**
 * Rest points the page settles on when the user stops scrolling:
 * p = 0 (intro title fully shown over the whole map) and, for each stage, the
 * moment its vehicle has just arrived at the pin (window start + LEG_END × width;
 * for stage 1 the intro camera zoom, done at p = 0.2, has also finished).
 */
export const REST_POINTS = [0, ...S8.map(([a, b]) => a + LEG_END * (b - a))];

/** No guiding in the first/last 10% of the range, so the section can be entered and left freely. */
export const GUIDE_EDGE = 0.1;
