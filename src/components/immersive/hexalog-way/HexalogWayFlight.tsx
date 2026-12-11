"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { HexalogWayStatic } from "./HexalogWayStatic";
import { SNAP_MAX, SNAP_MIN, clamp, nearestRest, overlayAt } from "./timeline";
import type { WayStep } from "./types";
import type { FlightScene } from "./scene";

export type { WayStep };

/* -------------------------------------------------------------------------- */
/* Capability detection                                                       */
/* -------------------------------------------------------------------------- */

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

let webgl2Support: boolean | undefined;
function supportsWebGL2() {
  if (webgl2Support === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      webgl2Support = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl2Support = false;
    }
  }
  return webgl2Support;
}

type Mode = "unknown" | "flight" | "static";
const subscribeMotion = (onChange: () => void) => {
  const mql = window.matchMedia(REDUCED_MOTION);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};
const modeSnapshot = (): Mode =>
  !window.matchMedia(REDUCED_MOTION).matches && supportsWebGL2() ? "flight" : "static";
const modeServer = (): Mode => "unknown";

/* -------------------------------------------------------------------------- */

/**
 * Section 08 — "The Hexalog Way" as a 3D flight (Clear View prototype).
 *
 * The section is 400svh tall with a 100svh sticky stage: ~3 screens of
 * scrolling scrub the flight forwards and backwards. When the user stops
 * scrolling inside the section the page eases to the nearest rest point
 * (title, cockpit, each card); see "Guided rest points" in the effect.
 *
 * Layout-shift strategy: the server renders BOTH the flight shell and the
 * static Figma section, and CSS picks one (`motion-reduce:`), so reduced-motion
 * users and everyone else get their final layout from the first paint. After
 * hydration the unused branch is dropped. Only browsers without WebGL2 (or a
 * failed scene build) switch 400svh → static after hydration. Without JS a
 * <noscript> style shows the static section.
 */
export function HexalogWayFlight({ steps }: { steps: WayStep[] }) {
  const staticId = useId();
  const flightId = useId();
  const detected = useSyncExternalStore(subscribeMotion, modeSnapshot, modeServer);
  const [failed, setFailed] = useState(false);

  // The timeline is authored for exactly four steps.
  const mode: Mode = failed || steps.length !== 4 ? "static" : detected;

  return (
    <>
      {mode !== "flight" && (
        <div data-hx-way-static="" className={mode === "unknown" ? "hidden motion-reduce:block" : undefined}>
          <HexalogWayStatic steps={steps} headingId={staticId} />
        </div>
      )}
      {mode !== "static" && (
        <div data-hx-way-flight="" className={mode === "unknown" ? "motion-reduce:hidden" : undefined}>
          {mode === "unknown" && (
            <noscript>
              <style>{"[data-hx-way-flight]{display:none!important}[data-hx-way-static]{display:block!important}"}</style>
            </noscript>
          )}
          <Flight steps={steps} headingId={flightId} active={mode === "flight"} onFail={() => setFailed(true)} />
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */

const DISPOSE_DELAY = 4000;
/** Scroll idle time before easing to a rest point. */
const REST_IDLE_MS = 180;

const cardBackground: CSSProperties = {
  background: "linear-gradient(180deg, rgb(75 36 146 / 0.42), rgb(20 9 48 / 0.6))",
};
const posterBackground: CSSProperties = {
  background:
    "linear-gradient(180deg, #3a2777 0%, #6b4c86 38%, #d987a8 62%, #ffb07a 66%, #3a3046 67%, #1a1424 100%)",
};
const flashBackground: CSSProperties = {
  background: "radial-gradient(circle at 50% 45%, #fff, #e6defc 60%, #b9a8f0)",
};
// Yellow corner brackets around each card (prototype `.card::before`).
const Y = "linear-gradient(#ffd728,#ffd728)";
const cornerBackground: CSSProperties = {
  background: [
    `${Y} 0 0/22px 2px`,
    `${Y} 0 0/2px 22px`,
    `${Y} 100% 0/22px 2px`,
    `${Y} 100% 0/2px 22px`,
    `${Y} 0 100%/22px 2px`,
    `${Y} 0 100%/2px 22px`,
    `${Y} 100% 100%/22px 2px`,
    `${Y} 100% 100%/2px 22px`,
  ]
    .map((l) => `${l} no-repeat`)
    .join(","),
};
// Keyframes for the "Scroll to take off" mouse icon. The project's Turbopack CSS
// rule disables CSS modules, so this is a React-hoisted, de-duplicated <style>.
const WHEEL_CSS = "@keyframes hx-way-wheel{50%{transform:translateY(8px);opacity:.3}}";

type HxHook = { render(p: number): void; release(): void; readonly ready: boolean; readonly p: number };

function Flight({
  steps,
  headingId,
  active,
  onFail,
}: {
  steps: WayStep[];
  headingId: string;
  /** false while the server/hydration render is still undecided: markup only. */
  active: boolean;
  onFail: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const stepLabelRef = useRef<HTMLSpanElement>(null);
  const segRefs = useRef<Array<HTMLElement | null>>([]);
  const cardRefs = useRef<Array<HTMLLIElement | null>>([]);
  const onFailRef = useRef(onFail);
  useEffect(() => {
    onFailRef.current = onFail;
  });

  // Labels drawn on the cockpit screen; a string key keeps the effect stable
  // when the parent passes a fresh-but-equal array.
  const labelsKey = JSON.stringify(steps.map((s) => [s.title, s.duration]));

  useEffect(() => {
    if (!active) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const holder = holderRef.current;
    if (!section || !stage || !holder) return;
    const labels = (JSON.parse(labelsKey) as Array<[string, string]>).map(([title, duration]) => ({ title, duration }));
    const lite =
      window.matchMedia("(max-width: 767px), (pointer: coarse)").matches || (navigator.hardwareConcurrency ?? 8) <= 4;

    let scene: FlightScene | null = null;
    let loading = false;
    let near = false;
    let cancelled = false;
    let raf = 0;
    let disposeTimer: ReturnType<typeof setTimeout> | undefined;
    let override: number | null = null;
    let cur = -1;
    let last = 0;
    const t0 = performance.now();
    const n = steps.length;

    const range = () => Math.max(1, section.offsetHeight - stage.clientHeight);
    const readTarget = () => clamp(-section.getBoundingClientRect().top / range());

    const applyOverlay = (p: number) => {
      const o = overlayAt(p);
      const title = titleRef.current;
      if (title) {
        title.style.opacity = String(o.titleOpacity);
        title.style.transform = `translateY(${o.titleY}px)`;
      }
      if (hintRef.current) hintRef.current.style.opacity = String(o.hintOpacity);
      if (hudRef.current) hudRef.current.style.opacity = String(o.hudOpacity);
      o.cards.forEach((c, i) => {
        const el = cardRefs.current[i];
        if (el) {
          el.style.opacity = String(c.opacity);
          el.style.transform = `translateY(${c.y}px) scale(${c.scale})`;
          // Skip the backdrop blur for fully hidden cards (they stay in the a11y tree).
          el.style.backdropFilter = c.opacity < 0.01 ? "none" : "";
        }
        const seg = segRefs.current[i];
        if (seg) seg.style.width = `${c.progress * 100}%`;
      });
      if (stepLabelRef.current) stepLabelRef.current.textContent = `Step ${o.active + 1} of ${n}`;
      return o.active;
    };

    const draw = (p: number, now: number) => {
      const act = applyOverlay(p);
      if (scene) {
        const f = scene.render(p, (now - t0) / 1000, act);
        if (flashRef.current) flashRef.current.style.opacity = f.flash.toFixed(3);
      }
    };

    /* ---- Guided rest points -------------------------------------------------
     * After REST_IDLE_MS without scroll (and no finger/pointer held down) the
     * page eases to the nearest rest point with an own rAF tween. Any wheel,
     * touch, pointer or key input cancels the tween on the spot and re-arms the
     * idle timer; nothing is ever locked. No snapping while p is in the first
     * or last 10% of the range, or with prefers-reduced-motion.
     */
    let lastScroll = 0;
    let scrolledSinceRest = false;
    let held = false; // touch or pointer currently down
    let tween: { from: number; to: number; start: number; dur: number } | null = null;
    let ownScrollUntil = 0; // scroll events before this time are our own tween writes
    const reduceMotion = window.matchMedia(REDUCED_MOTION);

    const cancelTween = () => {
      tween = null;
    };
    const onInput = (e: Event) => {
      cancelTween();
      lastScroll = performance.now();
      if (e.type === "touchstart" || e.type === "pointerdown") held = true;
      else if (e.type === "touchend" || e.type === "touchcancel" || e.type === "pointerup" || e.type === "pointercancel") held = false;
    };
    const onScroll = () => {
      const now = performance.now();
      if (tween || now < ownScrollUntil) return;
      lastScroll = now;
      scrolledSinceRest = true;
    };
    const inputEvents = ["wheel", "touchstart", "touchmove", "touchend", "touchcancel", "pointerdown", "pointerup", "pointercancel", "keydown"];
    inputEvents.forEach((ev) => window.addEventListener(ev, onInput, { passive: true }));
    window.addEventListener("scroll", onScroll, { passive: true });

    const scrollToY = (y: number) => {
      ownScrollUntil = performance.now() + 120;
      // `instant` overrides the site's `html { scroll-behavior: smooth }`.
      window.scrollTo({ top: y, behavior: "instant" });
    };

    const maybeRest = (now: number) => {
      if (tween || held || !scrolledSinceRest || now - lastScroll < REST_IDLE_MS || reduceMotion.matches) return;
      scrolledSinceRest = false;
      const r = section.getBoundingClientRect();
      const p = clamp(-r.top / range());
      if (r.top > 0 || p < SNAP_MIN || p > SNAP_MAX) return;
      const dy = (nearestRest(p) - p) * range();
      if (Math.abs(dy) < 2) return;
      tween = { from: window.scrollY, to: window.scrollY + dy, start: now, dur: clamp(Math.abs(dy) * 1.1, 280, 750) };
    };

    const stepTween = (now: number) => {
      if (!tween) return;
      const u = clamp((now - tween.start) / tween.dur);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; // easeInOutCubic
      scrollToY(Math.round(tween.from + (tween.to - tween.from) * e));
      if (u >= 1) tween = null;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      stepTween(now);
      maybeRest(now);
      const target = override ?? readTarget();
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      // Prototype smoothing (cur += (target - cur) * .12 per 60 Hz frame), made frame-rate independent.
      if (cur < 0 || override !== null) cur = target;
      else cur += (target - cur) * (1 - Math.pow(1 - 0.12, dt * 60));
      const r = section.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= window.innerHeight) return;
      draw(cur, now);
    };

    const resize = () => scene?.resize(stage.clientWidth, stage.clientHeight);

    const ensureScene = () => {
      if (scene || loading) return;
      loading = true;
      import("./scene")
        .then((m) => m.createFlightScene({ container: holder, steps: labels, lite }))
        .then((s) => {
          loading = false;
          if (cancelled || !near) {
            s.dispose();
            return;
          }
          scene = s;
          resize();
          draw(cur < 0 ? readTarget() : cur, performance.now());
          holder.style.opacity = "1";
        })
        .catch(() => {
          loading = false;
          if (!cancelled) onFailRef.current();
        });
    };

    const disposeScene = () => {
      holder.style.opacity = "0";
      scene?.dispose();
      scene = null;
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (near) {
          clearTimeout(disposeTimer);
          last = 0;
          if (!raf) raf = requestAnimationFrame(frame);
          ensureScene();
        } else {
          cancelTween();
          cancelAnimationFrame(raf);
          raf = 0;
          disposeTimer = setTimeout(disposeScene, DISPOSE_DELAY);
        }
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    io.observe(section);

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    applyOverlay(readTarget());

    let hx: HxHook | undefined;
    if (process.env.NODE_ENV !== "production") {
      hx = {
        render(p: number) {
          override = clamp(p);
          cur = override;
          draw(override, performance.now());
        },
        release() {
          override = null;
        },
        get ready() {
          return !!scene;
        },
        get p() {
          return cur;
        },
      };
      (window as unknown as { __hx?: HxHook }).__hx = hx;
    }

    return () => {
      cancelled = true;
      io.disconnect();
      ro.disconnect();
      inputEvents.forEach((ev) => window.removeEventListener(ev, onInput));
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(disposeTimer);
      disposeScene();
      const w = window as unknown as { __hx?: HxHook };
      if (hx && w.__hx === hx) delete w.__hx;
    };
  }, [active, labelsKey, steps.length]);

  return (
    <section ref={sectionRef} aria-labelledby={headingId} className="relative h-[400svh]">
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden bg-[#120a2e] text-lavender">
        {/* Poster shown until the 3D scene has rendered its first frame. */}
        <div aria-hidden className="absolute inset-0" style={posterBackground} />
        <div ref={holderRef} aria-hidden className="absolute inset-0 opacity-0 transition-opacity duration-700" />
        <div ref={flashRef} aria-hidden className="pointer-events-none absolute inset-0 opacity-0" style={flashBackground} />

        <div
          ref={titleRef}
          className="pointer-events-none absolute top-[clamp(104px,16vh,170px)] right-[max(5vw,16px)] left-[max(5vw,16px)] max-w-[640px] will-change-transform [text-shadow:0_2px_24px_rgb(20_8_50/0.35)]"
        >
          <h2
            id={headingId}
            className="font-display text-[clamp(40px,5.4vw,72px)] leading-[1.04] font-bold tracking-[-0.04em]"
          >
            The{" "}
            <span className="rounded-[3px] bg-accent-yellow px-[0.14em] text-deep-purple [text-shadow:none]">
              Hexalog Way
            </span>
          </h2>
        </div>

        <div
          ref={hintRef}
          aria-hidden
          className="pointer-events-none absolute bottom-[calc(28px+env(safe-area-inset-bottom,0px))] left-1/2 flex -translate-x-1/2 items-center gap-2.5 text-[14px] whitespace-nowrap"
        >
          <style href="hx-way-wheel" precedence="default">
            {WHEEL_CSS}
          </style>
          <span className="relative h-[34px] w-[22px] rounded-[12px] border-[1.5px] border-current">
            <span className="absolute top-[7px] left-1/2 -ml-[1.5px] h-[7px] w-[3px] animate-[hx-way-wheel_1.6s_ease-in-out_infinite] rounded-[2px] bg-current motion-reduce:animate-none" />
          </span>
          Scroll to take off
        </div>

        <div
          ref={hudRef}
          className="pointer-events-none absolute top-[clamp(92px,15vh,160px)] left-1/2 w-[min(580px,calc(100vw-32px))] -translate-x-1/2 opacity-0"
        >
          <div aria-hidden className="mb-[22px] flex items-center gap-3 text-[13px] text-lavender/85">
            <div className="grid flex-1 grid-cols-4 gap-1.5">
              {steps.map((s, i) => (
                <span key={s.num} className="h-[3px] overflow-hidden rounded-[2px] bg-lavender/20">
                  <b
                    ref={(el) => {
                      segRefs.current[i] = el;
                    }}
                    className="block h-full w-0 bg-accent-yellow"
                  />
                </span>
              ))}
            </div>
            <span ref={stepLabelRef} className="whitespace-nowrap tabular-nums">
              Step 1 of {steps.length}
            </span>
          </div>

          <ol className="grid">
            {steps.map((step, i) => (
              <li
                key={step.num}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="relative col-start-1 row-start-1 rounded-[18px] border border-lavender/20 px-[22px] pt-[22px] pb-6 opacity-0 backdrop-blur-[10px] will-change-[transform,opacity] sm:px-[30px] sm:pt-[26px] sm:pb-7"
                style={cardBackground}
              >
                <span aria-hidden className="pointer-events-none absolute -inset-[9px]" style={cornerBackground} />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15px] text-lavender/75 tabular-nums">Step {step.num}</span>
                  <span className="rounded-full bg-accent-yellow px-[11px] py-1 text-[13px] leading-[1.2] font-semibold whitespace-nowrap text-deep-purple">
                    {step.duration}
                  </span>
                </div>
                <h3 className="mt-3.5 mb-2.5 font-display text-[clamp(26px,3vw,38px)] leading-[1.08] font-bold tracking-[-0.02em]">
                  {step.title}
                </h3>
                <p className="max-w-[46ch] text-[16px] leading-[1.5] text-lavender/90 sm:text-[17px]">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>

      </div>
    </section>
  );
}
