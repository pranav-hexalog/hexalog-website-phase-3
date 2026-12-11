"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type JSX } from "react";
import { attachScrollGuide } from "../route-map/guide";
import { HexalogWayStatic } from "./HexalogWayStatic";
import { GUIDE_EDGE, REST_POINTS } from "./timeline";
import type { FlightScene, FlightStep } from "./scene";
import type { WayArrival, WayStep } from "./types";

export type { WayArrival, WayStep };

/** Pinned scroll length (prototype: 780vh, halved like the route map). */
const SECTION_HEIGHT = "h-[450svh]";
const ARROW_PATH = "M4 12h15M13.5 6.5L19 12l-5.5 5.5";

/* ------------------------------------------------------------ capability */

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
let webglCache: boolean | null = null;
function canRender3D() {
  if (webglCache !== null) return webglCache;
  let ok = false;
  try {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) < 2;
    if (!lowEnd) {
      const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      ok = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    ok = false;
  }
  webglCache = ok;
  return ok;
}
function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getImmersiveSnapshot = () => !window.matchMedia(REDUCED_MOTION).matches && canRender3D();
const getServerSnapshot = () => false;

/* ------------------------------------------------------------ immersive */

function ImmersiveWay({
  steps,
  arrival,
  headingId,
  onFail,
}: {
  steps: WayStep[];
  arrival: WayArrival;
  headingId: string;
  onFail: () => void;
}) {
  const wayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const msgRef = useRef<HTMLDivElement>(null);
  const msgNumRef = useRef<HTMLSpanElement>(null);
  const msgDurRef = useRef<HTMLSpanElement>(null);
  const msgTitleRef = useRef<HTMLHeadingElement>(null);
  const msgBodyRef = useRef<HTMLParagraphElement>(null);
  const msgProofRef = useRef<HTMLSpanElement>(null);
  const cutRef = useRef<HTMLDivElement>(null);
  const arrivalRef = useRef<HTMLDivElement>(null);
  // Scene input: every step needs a proof line and an OMS row (fallbacks for pages without them).
  const stepsKey = JSON.stringify(
    steps.slice(0, 4).map(
      (s): FlightStep => ({ title: s.title, duration: s.duration, body: s.body, proof: s.proof ?? "", oms: s.oms ?? [s.title, "Done ✓"] }),
    ),
  );

  useEffect(() => {
    const way = wayRef.current;
    const host = hostRef.current;
    if (!way || !host) return;
    const flightSteps = JSON.parse(stepsKey) as FlightStep[];
    let scene: FlightScene | null = null;
    let loading: AbortController | null = null;
    let near = false;
    let disposeTimer = 0;
    const teardown = () => {
      loading?.abort();
      loading = null;
      scene?.dispose();
      scene = null;
    };
    const start = () => {
      if (scene || loading) return;
      const ac = new AbortController();
      loading = ac;
      import("./scene")
        .then((m) =>
          m.createFlightScene({
            container: host,
            way,
            steps: flightSteps,
            overlays: {
              flash: flashRef.current,
              title: titleRef.current,
              hint: hintRef.current,
              msg: msgRef.current,
              msgNum: msgNumRef.current,
              msgDur: msgDurRef.current,
              msgTitle: msgTitleRef.current,
              msgBody: msgBodyRef.current,
              msgProof: msgProofRef.current,
              cut: cutRef.current,
              arrival: arrivalRef.current,
            },
            onContextLost: () => {
              teardown();
              if (near) start();
            },
            signal: ac.signal,
          }),
        )
        .then((s) => {
          if (ac.signal.aborted) return s.dispose();
          loading = null;
          scene = s;
        })
        .catch((err: unknown) => {
          if (ac.signal.aborted) return;
          loading = null;
          if (process.env.NODE_ENV !== "production") console.warn("[HexalogWayFlight] 3D scene failed, using static fallback", err);
          onFail();
        });
    };
    const io = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1].isIntersecting;
        window.clearTimeout(disposeTimer);
        if (near) start();
        else disposeTimer = window.setTimeout(teardown, 4000);
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(way);
    return () => {
      io.disconnect();
      window.clearTimeout(disposeTimer);
      teardown();
    };
  }, [stepsKey, onFail]);

  // Settle on the nearest step message when the user stops scrolling.
  useEffect(() => {
    const way = wayRef.current;
    const stage = stageRef.current;
    if (!way || !stage) return;
    return attachScrollGuide(way, stage, REST_POINTS, GUIDE_EDGE);
  }, []);

  return (
    <section ref={wayRef} aria-labelledby={headingId} className={`relative bg-[#120a2e] ${SECTION_HEIGHT}`}>
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden bg-[#120a2e] text-lavender">
        <div ref={hostRef} aria-hidden className="absolute inset-0" />
        <div
          ref={flashRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,#fff,#e6defc_60%,#b9a8f0)] opacity-0"
        />
        {/* Title over the runway; sits below the ~72px sticky site header. */}
        <div
          ref={titleRef}
          className="pointer-events-none absolute top-[max(108px,14vh)] right-[max(5vw,16px)] left-[max(5vw,16px)] max-w-[640px] [text-shadow:0_2px_24px_rgba(20,8,50,.35)]"
        >
          <h2 id={headingId} className="mb-[14px] font-display text-[clamp(40px,5.4vw,72px)] leading-[1.04] font-bold tracking-[-0.025em]">
            The <span className="bg-accent-yellow px-[.14em] text-deep-purple [text-shadow:none]">Hexalog Way</span>
          </h2>
          <p className="max-w-[34ch] text-[clamp(17px,1.5vw,20px)] opacity-90">Four steps from your first quote to your first shipment.</p>
        </div>
        <div
          ref={hintRef}
          aria-hidden
          className="absolute bottom-[calc(28px+env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 items-center gap-[10px] text-[14px] whitespace-nowrap"
        >
          <i className="relative h-[34px] w-[22px] rounded-[12px] border-[1.5px] border-current after:absolute after:top-[7px] after:left-1/2 after:-ml-[1.5px] after:h-[7px] after:w-[3px] after:animate-[scroll-wheel_1.6s_ease-in-out_infinite] after:rounded-[2px] after:bg-current motion-reduce:after:animate-none" />
          Scroll to take off
        </div>

        {/* Head-up-display message: the scene types the title and fades the rest in. */}
        <div
          ref={msgRef}
          aria-live="polite"
          className="pointer-events-none absolute top-[76px] left-1/2 w-[min(640px,calc(100vw-40px))] -translate-x-1/2 bg-[radial-gradient(ellipse_70%_80%_at_50%_50%,rgba(16,8,36,.42),rgba(16,8,36,.18)_65%,rgba(16,8,36,0)_100%)] px-[18px] py-4 text-white opacity-0 [text-shadow:0_0_12px_rgba(255,215,40,.25)] before:absolute before:top-0 before:left-0 before:size-[22px] before:border-t-2 before:border-l-2 before:border-accent-yellow before:opacity-85 after:absolute after:right-0 after:bottom-0 after:size-[22px] after:border-r-2 after:border-b-2 after:border-accent-yellow after:opacity-85 min-[701px]:top-[clamp(96px,14vh,150px)] min-[701px]:px-7 min-[701px]:py-[22px]"
        >
          <div className="flex gap-[14px] font-mono text-[12px] leading-none font-semibold tracking-[.12em] text-accent-yellow">
            <span>HXL OPS · ACARS</span>
            <span ref={msgNumRef}>MSG 01/04</span>
            <span ref={msgDurRef} className="ml-auto" />
          </div>
          <h3 ref={msgTitleRef} className="mt-3 mb-2 min-h-[1.12em] font-sans text-[clamp(24px,2.8vw,34px)] leading-[1.12] font-semibold tracking-[-0.015em]" />
          <p ref={msgBodyRef} className="max-w-[44ch] text-[14.5px] leading-[1.5] text-white/90 min-[701px]:text-[16px]" />
          <div className="mt-[14px] flex items-center gap-[10px] font-mono text-[13px] font-semibold tracking-[.06em] text-accent-yellow uppercase">
            <i className="size-2 rotate-45 bg-accent-yellow" />
            <span ref={msgProofRef} />
          </div>
        </div>

        <div ref={cutRef} aria-hidden className="pointer-events-none absolute inset-0 bg-[#fff3e2] opacity-0" />

        {/* Arrival panel once the freighter is parked in Mumbai. */}
        <div
          ref={arrivalRef}
          className="pointer-events-none invisible absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,rgba(20,8,48,0),rgba(20,8,48,.78)_55%,rgba(20,8,48,.9))] px-[max(5vw,20px)] pt-[120px] pb-[calc(48px+env(safe-area-inset-bottom))] text-white opacity-0"
        >
          <h3 className="mb-3 max-w-[16em] font-display text-[30px] leading-[1.04] font-bold tracking-[-0.025em] min-[701px]:text-[clamp(32px,4vw,56px)]">
            {arrival.titleLines[0]}
            <br />
            {arrival.titleLines[1]}
          </h3>
          <p className="mb-6 max-w-[34em] text-[15px] text-white/80 min-[701px]:text-[17px]">{arrival.sub}</p>
          <div className="flex flex-wrap gap-3">
            <a
              href={arrival.primary.href}
              className="inline-flex items-center gap-2 rounded-[10px] bg-accent-yellow px-[22px] py-[14px] text-[15px] font-semibold text-deep-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {arrival.primary.label}
              <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-none stroke-deep-purple stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
                <path d={ARROW_PATH} />
              </svg>
            </a>
            <a
              href={arrival.secondary.href}
              className="inline-flex items-center rounded-[10px] bg-white/[.12] px-[22px] py-[14px] text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {arrival.secondary.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Section 08 "The Hexalog Way": a scroll-scrubbed golden-hour cargo flight in a
 * Hexalog freighter. The four steps arrive as head-up-display messages, the
 * cockpit's centre screen runs a live Hexalog OMS view, and the flight ends
 * parked in Mumbai with the arrival CTAs. Settles on the nearest step when
 * scrolling stops. Renders the static Figma section on the server, for reduced
 * motion, without WebGL2 / on low-end devices, or if the scene fails to start.
 */
export function HexalogWayFlight({ steps, arrival }: { steps: WayStep[]; arrival: WayArrival }): JSX.Element {
  const headingId = useId();
  const capable = useSyncExternalStore(subscribeMotion, getImmersiveSnapshot, getServerSnapshot);
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  if (capable && !failed && steps.length >= 4) {
    return <ImmersiveWay steps={steps} arrival={arrival} headingId={headingId} onFail={onFail} />;
  }
  return <HexalogWayStatic steps={steps} headingId={headingId} />;
}
