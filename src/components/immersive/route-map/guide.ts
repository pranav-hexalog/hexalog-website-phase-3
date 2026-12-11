/**
 * "Guided" scrolling for the route map: when the user stops scrolling inside
 * the pinned range, ease the page to the nearest rest point (intro, or a
 * stage's vehicle just arriving at its pin). No CSS scroll-snap (that would
 * apply to the whole page) and no scroll locking: any new input cancels the
 * tween immediately.
 */
import { GUIDE_EDGE, REST_POINTS } from "./timeline";

const IDLE_MS = 180;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * @param way   the tall section
 * @param stage the sticky stage (its height defines the pinned scroll range)
 * @returns cleanup
 * @param rest  rest points (p values); defaults to the route map's
 * @param edge  no guiding within this distance of p = 0 and p = 1
 */
export function attachScrollGuide(
  way: HTMLElement,
  stage: HTMLElement,
  rest: readonly number[] = REST_POINTS,
  edge: number = GUIDE_EDGE,
): () => void {
  const reduced = window.matchMedia(REDUCED_MOTION);
  let idleTimer = 0;
  let tweenRaf = 0;
  let tweening = false;
  let pointerDown = false;
  let touching = false;

  const range = () => {
    const r = way.getBoundingClientRect();
    const top = r.top + window.scrollY;
    const len = Math.max(1, r.height - stage.clientHeight);
    return { top, len, p: -r.top / len };
  };

  const cancelTween = () => {
    if (!tweening) return;
    cancelAnimationFrame(tweenRaf);
    tweening = false;
  };

  const tweenTo = (y: number) => {
    const from = window.scrollY;
    const dist = y - from;
    if (Math.abs(dist) < 2) return;
    // ~350–750ms depending on distance
    const dur = clamp(250 + Math.abs(dist) * 0.6, 350, 750);
    const t0 = performance.now();
    tweening = true;
    const step = (now: number) => {
      if (!tweening) return;
      const t = clamp((now - t0) / dur, 0, 1);
      // `instant` so the site's `scroll-behavior: smooth` doesn't animate each step
      window.scrollTo({ top: from + dist * easeInOutCubic(t), behavior: "instant" });
      if (t < 1) tweenRaf = requestAnimationFrame(step);
      else tweening = false;
    };
    tweenRaf = requestAnimationFrame(step);
  };

  const settle = () => {
    if (tweening || pointerDown || touching || reduced.matches || document.hidden) return;
    const { top, len, p } = range();
    // Only while pinned, and never near the entry/exit edges.
    if (p < edge || p > 1 - edge) return;
    let best = rest[0];
    for (const r of rest) if (Math.abs(r - p) < Math.abs(best - p)) best = r;
    tweenTo(top + best * len);
  };

  const schedule = () => {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(settle, IDLE_MS);
  };

  const onScroll = () => {
    if (tweening) return; // our own tween
    schedule();
  };
  // Any new user input cancels a running tween and restarts the idle wait.
  const onInput = () => {
    cancelTween();
    schedule();
  };
  const onPointerDown = () => {
    pointerDown = true;
    onInput();
  };
  const onPointerUp = () => {
    pointerDown = false;
    schedule();
  };
  const onTouchStart = () => {
    touching = true;
    onInput();
  };
  const onTouchEnd = (e: TouchEvent) => {
    touching = e.touches.length > 0;
    // momentum scrolling keeps emitting scroll events, which re-arm the timer
    schedule();
  };

  const opts = { passive: true } as const;
  window.addEventListener("scroll", onScroll, opts);
  window.addEventListener("wheel", onInput, opts);
  window.addEventListener("keydown", onInput);
  window.addEventListener("pointerdown", onPointerDown, opts);
  window.addEventListener("pointerup", onPointerUp, opts);
  window.addEventListener("pointercancel", onPointerUp, opts);
  window.addEventListener("touchstart", onTouchStart, opts);
  window.addEventListener("touchend", onTouchEnd, opts);
  window.addEventListener("touchcancel", onTouchEnd, opts);

  return () => {
    window.clearTimeout(idleTimer);
    cancelTween();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("wheel", onInput);
    window.removeEventListener("keydown", onInput);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", onTouchEnd);
  };
}
