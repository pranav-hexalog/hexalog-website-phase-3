"use client";

/* eslint-disable @next/next/no-img-element -- tiny fixed-size Figma SVG icons */
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type JSX } from "react";
import { attachScrollGuide } from "./guide";
import type { RouteMapScene } from "./scene";

export type ChainStage = { label: string; sub: string; icon: string };

const ARROW = "/solutions/chain/arrow.svg";
const STAGE_COUNT = 8; // the 3D route has exactly eight checkpoints
/**
 * Immersive section height (prototype: 900vh). The 100svh stage stays pinned
 * for ~3.5 screens of scrolling, which scrub the whole journey.
 */
const SECTION_HEIGHT = "h-[450svh]";

/* ------------------------------------------------------------ capability */

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
let webglCache: boolean | null = null;

/** WebGL2 (required by three r163+) on real hardware, and not a very low-end device. */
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

/* ---------------------------------------------------------------- pieces */

function Heading({ id }: { id: string }) {
  return (
    <h2
      id={id}
      className="text-center font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]"
    >
      One platform to program
      <br />
      your{" "}
      <span className="bg-accent-yellow px-[6px] [text-shadow:none] box-decoration-clone">entire supply chain</span>
    </h2>
  );
}

/** Static Figma section: heading + white 8-stage card. Default / fallback render. */
function StaticChain({ stages, headingId }: { stages: ChainStage[]; headingId: string }) {
  return (
    <section aria-labelledby={headingId} className="bg-lavender px-5 py-16 sm:py-20 lg:py-[100px]">
      <Heading id={headingId} />
      <ol className="mx-auto mt-10 grid w-full max-w-[1325px] grid-cols-2 gap-x-4 gap-y-8 rounded-[12px] border border-[#e0dcf5] bg-white px-5 py-8 sm:grid-cols-4 xl:mt-12 xl:h-[176px] xl:grid-cols-8 xl:items-center xl:gap-0 xl:px-4 xl:py-0">
        {stages.map((s, i) => (
          <li key={s.label} className="relative flex flex-col items-center text-center">
            <span className="flex size-14 items-center justify-center rounded-full border border-[#e0dcf5] bg-lavender">
              <img src={s.icon} alt="" width={22} height={22} />
            </span>
            <span className="mt-3 font-display text-[15px] leading-[18px] font-bold text-deep-purple">{s.label}</span>
            <span className="mt-1 font-sans text-[12px] leading-[1.3] text-muted">{s.sub}</span>
            {i < stages.length - 1 && (
              <img src={ARROW} alt="" width={18} height={18} className="absolute top-[19px] -right-[9px] hidden xl:block" />
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

type StageState = "idle" | "done" | "on" | "up";
const stateOf = (i: number, active: number): StageState =>
  active < 0 ? "idle" : i < active ? "done" : i === active ? "on" : "up";

/**
 * Bottom strip over the 3D stage. Same stages/icons as the static card plus
 * the prototype's done / active / upcoming states; below 821px it collapses to
 * icons + a "01 / 08 · label" line (labels stay in the DOM as sr-only).
 */
function ChainStrip({ stages, active }: { stages: ChainStage[]; active: number }) {
  const cur = stages[Math.max(0, active)];
  const n = String(Math.max(0, active) + 1).padStart(2, "0");
  const total = String(stages.length).padStart(2, "0");
  return (
    <>
      <p aria-hidden className="flex flex-wrap items-baseline gap-2 px-[6px] pb-[10px] min-[821px]:hidden">
        <span className="font-sans text-[12px] text-muted tabular-nums">
          {n} / {total}
        </span>
        <span className="font-display text-[16px] leading-[1.2] font-bold text-deep-purple">{cur.label}</span>
        <span className="font-sans text-[13px] leading-[1.3] text-muted">{cur.sub}</span>
      </p>
      <ol aria-label="Shipment stages" className="grid grid-cols-8">
        {stages.map((s, i) => (
          <li
            key={s.label}
            data-state={stateOf(i, active)}
            aria-current={i === active ? "step" : undefined}
            className="group relative flex flex-col items-center px-[2px] text-center transition-opacity duration-[350ms] data-[state=up]:opacity-50 min-[821px]:px-[6px]"
          >
            <span className="grid size-8 place-items-center rounded-full border border-[#e0dcf5] bg-lavender transition-[background-color,border-color,box-shadow,transform] duration-[350ms] group-data-[state=done]:border-[#d3c6fb] group-data-[state=done]:bg-[#e6defe] group-data-[state=on]:scale-[1.08] group-data-[state=on]:border-purple-cta group-data-[state=on]:bg-purple-cta group-data-[state=on]:shadow-[0_0_0_3px_rgba(255,215,40,.65)] min-[821px]:mb-[10px] min-[821px]:size-14 min-[821px]:group-data-[state=on]:scale-110 min-[821px]:group-data-[state=on]:shadow-[0_0_0_5px_rgba(255,215,40,.6),0_8px_18px_-6px_rgba(75,37,146,.6)]">
              <img
                src={s.icon}
                alt=""
                width={22}
                height={22}
                className="size-4 transition-[filter] duration-[350ms] group-data-[state=on]:brightness-0 group-data-[state=on]:invert min-[821px]:size-[22px]"
              />
            </span>
            <span className="flex flex-col max-[820px]:sr-only">
              <span className="font-display text-[15px] leading-[18px] font-bold text-deep-purple">{s.label}</span>
              <span className="mt-[3px] font-sans text-[12px] leading-[1.3] text-muted">{s.sub}</span>
            </span>
            {/* done: tint the lilac Figma arrow towards brand purple, as in the prototype */}
            {i < stages.length - 1 && (
              <img
                src={ARROW}
                alt=""
                width={18}
                height={18}
                className="absolute top-[9px] -right-[7px] size-[14px] transition-[filter] duration-[350ms] group-data-[state=done]:brightness-[.42] group-data-[state=done]:saturate-[3.5] min-[821px]:top-[19px] min-[821px]:-right-[9px] min-[821px]:size-[18px]"
              />
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

/* ------------------------------------------------------------ immersive */

function ImmersiveChain({
  stages,
  headingId,
  onFail,
}: {
  stages: ChainStage[];
  headingId: string;
  onFail: () => void;
}) {
  const wayRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const chainRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const stageRef = useRef<HTMLDivElement>(null);
  const labelsKey = stages.map((s) => s.label).join("\n");

  useEffect(() => {
    const way = wayRef.current;
    const host = hostRef.current;
    if (!way || !host) return;
    const labels = labelsKey.split("\n");
    let scene: RouteMapScene | null = null;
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
      // Heavy scene (and `three`) is only fetched once the section is near.
      import("./scene")
        .then((m) =>
          m.createRouteMapScene({
            host,
            way,
            title: titleRef.current,
            chain: chainRef.current,
            labels,
            onStep: setActive,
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
          if (process.env.NODE_ENV !== "production") console.warn("[RouteMapChain] 3D scene failed, using static fallback", err);
          onFail();
        });
    };

    // Build when the section is within a viewport of the screen; release the
    // GPU a few seconds after it has scrolled well out of range.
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
  }, [labelsKey, onFail]);

  // Settle on the nearest stage when the user stops scrolling mid-journey.
  useEffect(() => {
    const way = wayRef.current;
    const stage = stageRef.current;
    if (!way || !stage) return;
    return attachScrollGuide(way, stage);
  }, []);

  return (
    <section ref={wayRef} aria-labelledby={headingId} className={`relative bg-[#e9e3f7] ${SECTION_HEIGHT}`}>
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden">
        <div ref={hostRef} aria-hidden className="absolute inset-0" />
        {/* Sits below the ~72px sticky site header. */}
        <div
          ref={titleRef}
          className="pointer-events-none absolute inset-x-4 top-[max(108px,14vh)] [text-shadow:0_1px_18px_rgba(255,255,255,.75)]"
        >
          <Heading id={headingId} />
        </div>
        <div
          ref={chainRef}
          className="absolute bottom-[max(18px,env(safe-area-inset-bottom))] left-1/2 w-[min(1180px,calc(100%-32px))] -translate-x-1/2 rounded-[12px] border border-[#e0dcf5] bg-white/95 px-[10px] py-3 shadow-[0_18px_50px_-18px_rgba(38,18,77,.35),0_2px_6px_rgba(38,18,77,.06)] backdrop-blur-[8px] min-[821px]:px-[14px] min-[821px]:pt-[18px] min-[821px]:pb-4"
        >
          <ChainStrip stages={stages} active={active} />
        </div>
      </div>
    </section>
  );
}

/**
 * Section 05 "One platform (chain)": scroll-scrubbed 3D route map that follows
 * a shipment through the eight stages, gently settling on the nearest stage
 * when scrolling stops. Renders the static Figma section on the
 * server, for reduced motion, without WebGL2 / on low-end devices, or if the 3D
 * scene fails to start.
 */
export function RouteMapChain({ stages }: { stages: ChainStage[] }): JSX.Element {
  const headingId = useId();
  const capable = useSyncExternalStore(subscribeMotion, getImmersiveSnapshot, getServerSnapshot);
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);

  if (capable && !failed && stages.length === STAGE_COUNT) {
    return <ImmersiveChain stages={stages} headingId={headingId} onFail={onFail} />;
  }
  return <StaticChain stages={stages} headingId={headingId} />;
}
