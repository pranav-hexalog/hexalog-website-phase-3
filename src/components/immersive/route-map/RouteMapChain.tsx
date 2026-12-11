"use client";

/* eslint-disable @next/next/no-img-element -- tiny fixed-size Figma SVG icons */
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type JSX } from "react";
import type React from "react";
import { attachScrollGuide } from "./guide";
import type { RouteMapScene } from "./scene";
import type { ChainStage, ChainSummary } from "@/data/solutions/d2c";

export type { ChainStage, ChainSummary };

const ARROW = "/solutions/chain/arrow.svg";
const STAGE_COUNT = 8; // the 3D route has exactly eight checkpoints
/**
 * Immersive section height (prototype: 900vh). The 100svh stage stays pinned
 * for ~3.5 screens of scrolling, which scrub the whole journey and the summary.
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

/* ------------------------------------------------------------ overlays */

const ARROW_PATH = "M4 12h15M13.5 6.5L19 12l-5.5 5.5";

/** Hexalog mark (same paths as the logo painted in the scene). */
function HexMark({ className }: { className?: string }) {
  return (
    <svg viewBox="190 150 620 700" aria-hidden className={className}>
      <path fill="#834DFB" d="M207 330L501 500L501 838L207 668Z" />
      <path fill="#4B2592" d="M501 500L795 330L795 668L501 838Z" />
      <path fill="#8F91FF" d="M501 160L795 330L692 389L589 330L501 381L604 440L501 500L207 330L310 271L412 330L501 279L399 219Z" />
    </svg>
  );
}

/** Live tracking card (top right): route, progress bar and the latest events. */
function TrackCard({
  stages,
  active,
  cardRef,
  fillRef,
}: {
  stages: ChainStage[];
  active: number;
  cardRef: React.Ref<HTMLDivElement>;
  fillRef: React.Ref<HTMLElement>;
}) {
  const from = stages[0].place;
  const to = stages[stages.length - 1].place;
  const log = active < 0 ? [] : stages.slice(Math.max(0, active - 3), active + 1).reverse();
  return (
    <div
      ref={cardRef}
      aria-live="polite"
      className="absolute top-[76px] right-3 left-3 rounded-[18px] bg-white/95 px-3 py-[10px] font-sans text-[13px] text-deep-purple opacity-0 shadow-[0_18px_40px_-16px_rgba(20,30,50,.35)] backdrop-blur-[8px] min-[821px]:top-[88px] min-[821px]:right-[22px] min-[821px]:left-auto min-[821px]:w-[300px] min-[821px]:px-4 min-[821px]:pt-4 min-[821px]:pb-3"
    >
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-[#2fbf71] shadow-[0_0_0_4px_rgba(47,191,113,.18)]" />
        {/* TODO: illustrative shipment, confirm before launch */}
        <b className="text-[14px] font-semibold">Shipment HX-0193</b>
        <em className="ml-auto rounded-full border border-[#e1ddf5] px-2 py-[2px] text-[11px] text-[#8b86a3] not-italic">Illustrative</em>
      </div>
      <div className="my-[6px] flex items-center gap-[6px] text-[13px] font-semibold min-[821px]:mt-[10px] min-[821px]:mb-2">
        <span>{from}</span>
        <svg viewBox="0 0 24 24" aria-hidden className="size-4 fill-none stroke-[#8f91ff] stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
          <path d={ARROW_PATH} />
        </svg>
        <span>{to}</span>
      </div>
      <div className="h-[6px] overflow-hidden rounded-[6px] bg-[#efecfb]">
        <i ref={fillRef} className="block h-full w-0 rounded-[6px] bg-[linear-gradient(90deg,#4b2592,#834dfb)]" />
      </div>
      <ol className="mt-3 hidden min-[821px]:block">
        {log.map((s, i) => (
          <li
            key={s.label}
            className={`grid grid-cols-[16px_1fr] gap-x-[10px] gap-y-[2px] border-t border-[#f1eff8] py-[6px] first:border-t-0 ${i ? "opacity-60" : ""}`}
          >
            <i className={`relative row-span-2 mt-px size-4 rounded-full after:absolute after:inset-[5px] after:rounded-full after:bg-purple-cta ${i ? "bg-[#e6defe]" : "bg-accent-yellow"}`} />
            <b className="text-[13px] font-semibold">{s.event[0]}</b>
            <span className="text-[12px] text-[#8b86a3]">{s.event[1]}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Hub infographic: Hexalog at the centre of all eight stages (prototype SVG). */
const HUB_LABELS: [number, number, "middle" | "start" | "end"][] = [
  [300, 42, "middle"], [457, 107, "start"], [522, 264, "start"], [457, 421, "start"],
  [300, 486, "middle"], [143, 421, "end"], [78, 264, "end"], [143, 107, "end"],
];
function Hub({ stages }: { stages: ChainStage[] }) {
  return (
    <svg viewBox="0 0 600 520" role="img" aria-label="Hexalog at the centre of all eight stages" className="block h-auto w-full overflow-visible">
      <circle cx="300" cy="260" r="170" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="1" />
      <circle cx="300" cy="260" r="202" fill="none" stroke="rgba(255,215,40,.18)" strokeWidth="1" strokeDasharray="2 7" />
      {stages.map((s, k) => {
        const a = (k * Math.PI) / 4;
        const x = +(300 + 170 * Math.sin(a)).toFixed(1);
        const y = +(260 - 170 * Math.cos(a)).toFixed(1);
        const d = k * 0.05;
        const [lx, ly, anchor] = HUB_LABELS[k];
        return (
          <g key={s.label}>
            <line
              x1="300"
              y1="260"
              x2={x}
              y2={y}
              pathLength={1}
              stroke="#ffd728"
              strokeWidth="1.6"
              strokeDasharray="1"
              style={{ strokeDashoffset: `calc(1 - clamp(0, (var(--e) - .35 - ${d}) * 2.6, 1))` }}
            />
            <g style={{ opacity: `clamp(0, (var(--e) - .2 - ${d}) * 3, 1)` }}>
              <circle cx={x} cy={y} r="27" fill="#fff" />
              <image href={s.icon} x={x - 12} y={y - 12} width="24" height="24" />
              <text x={lx} y={ly} textAnchor={anchor} className="fill-white font-sans text-[20px] font-semibold min-[821px]:text-[14px]">
                <tspan className="hidden fill-accent-yellow min-[821px]:inline">{String(k + 1).padStart(2, "0")} </tspan>
                {s.label}
              </text>
            </g>
          </g>
        );
      })}
      <polygon points="300,198 353.7,229 353.7,291 300,322 246.3,291 246.3,229" fill="#ffd728" />
      <svg x="266" y="222" width="68" height="76" viewBox="190 150 620 700">
        <path fill="#834DFB" d="M207 330L501 500L501 838L207 668Z" />
        <path fill="#4B2592" d="M501 500L795 330L795 668L501 838Z" />
        <path fill="#8F91FF" d="M501 160L795 330L692 389L589 330L501 381L604 440L501 500L207 330L310 271L412 330L501 279L399 219Z" />
      </svg>
    </svg>
  );
}

/** Closing screen: "Hexalog makes it all possible", 1 partner / contract / invoice, CTAs and the hub. */
function Summary({ stages, summary, sumRef }: { stages: ChainStage[]; summary: ChainSummary; sumRef: React.Ref<HTMLDivElement> }) {
  return (
    <div
      ref={sumRef}
      style={{ "--e": 0 } as React.CSSProperties}
      className="pointer-events-none invisible absolute inset-0 grid place-items-start justify-center overflow-auto bg-[radial-gradient(120%_90%_at_70%_50%,rgba(38,18,77,.78),rgba(20,8,48,.94))] px-4 pt-7 pb-6 text-white opacity-0 min-[821px]:place-items-center min-[821px]:px-[max(4vw,16px)] min-[821px]:py-6"
    >
      <div className="grid w-full max-w-[1240px] gap-3 min-[821px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] min-[821px]:items-center min-[821px]:gap-12">
        <div>
          <h3 className="mb-[14px] font-display text-[30px] leading-[1.02] font-bold tracking-[-0.025em] min-[821px]:text-[clamp(34px,4.2vw,58px)]">
            {summary.titleLines[0]}
            <br />
            {summary.titleLines[1]}
          </h3>
          <p className="mb-[18px] max-w-[30em] text-[14.5px] leading-[1.5] text-white/80 min-[821px]:mb-[34px] min-[821px]:text-[17px]">{summary.sub}</p>
          {/* TODO confirm the "1 contract / 1 invoice" claim before launch */}
          <ul className="mb-5 flex gap-[30px] min-[821px]:mb-9 min-[821px]:gap-11">
            {["partner", "contract", "invoice"].map((w) => (
              <li key={w}>
                <b className="block font-display text-[44px] leading-[.9] font-bold tracking-[-0.03em] text-accent-yellow min-[821px]:text-[clamp(52px,6vw,84px)]">1</b>
                <span className="mt-2 block text-[11.5px] tracking-[.14em] text-white/85 uppercase min-[821px]:text-[15px]">{w}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <a
              href={summary.primary.href}
              className="inline-flex items-center gap-2 rounded-[10px] bg-accent-yellow px-4 py-3 text-[14px] font-semibold text-deep-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-[821px]:px-[22px] min-[821px]:py-[14px] min-[821px]:text-[15px]"
            >
              {summary.primary.label}
              <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-none stroke-deep-purple stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
                <path d={ARROW_PATH} />
              </svg>
            </a>
            <a
              href={summary.secondary.href}
              className="inline-flex items-center gap-2 rounded-[10px] bg-white/10 px-4 py-3 text-[14px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-[821px]:px-[22px] min-[821px]:py-[14px] min-[821px]:text-[15px]"
            >
              {summary.secondary.label}
            </a>
          </div>
        </div>
        <div className="order-first mx-auto w-full max-w-[360px] min-[821px]:order-none min-[821px]:max-w-[min(100%,calc((100svh-120px)*1.15))]">
          <Hub stages={stages} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ immersive */

function ImmersiveChain({
  stages,
  summary,
  headingId,
  onFail,
}: {
  stages: ChainStage[];
  summary: ChainSummary;
  headingId: string;
  onFail: () => void;
}) {
  const wayRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const chainRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLElement>(null);
  const proofRef = useRef<HTMLDivElement>(null);
  const sumRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const stageRef = useRef<HTMLDivElement>(null);
  const labelsKey = stages.map((s) => `${s.label}\t${s.place}`).join("\n");

  useEffect(() => {
    const way = wayRef.current;
    const host = hostRef.current;
    if (!way || !host) return;
    const rows = labelsKey.split("\n").map((r) => r.split("\t"));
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
            overlays: {
              title: titleRef.current,
              chain: chainRef.current,
              track: trackRef.current,
              trackFill: fillRef.current,
              proof: proofRef.current,
              summary: sumRef.current,
            },
            labels: rows.map((r) => r[0]),
            places: rows.map((r) => r[1]),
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
    <section ref={wayRef} aria-labelledby={headingId} className={`relative bg-[#f0d6bd] ${SECTION_HEIGHT}`}>
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden">
        <div ref={hostRef} aria-hidden className="absolute inset-0" />
        {/* Sits below the ~72px sticky site header. */}
        <div
          ref={titleRef}
          className="pointer-events-none absolute inset-x-4 top-[max(108px,14vh)] [text-shadow:0_1px_18px_rgba(255,255,255,.75)]"
        >
          <Heading id={headingId} />
        </div>
        <TrackCard stages={stages} active={active} cardRef={trackRef} fillRef={fillRef} />
        {/* Proof line with the Hexalog mark: re-animates whenever the stage changes. */}
        <div
          ref={proofRef}
          aria-live="polite"
          className="invisible absolute bottom-[112px] left-1/2 w-[calc(100vw-40px)] -translate-x-1/2 min-[821px]:bottom-[184px] min-[821px]:w-auto"
        >
          {active >= 0 && (
            <p
              key={active}
              className="flex animate-[fade-in_.35s_ease_both] items-center gap-[10px] rounded-2xl bg-deep-purple py-[10px] pr-[18px] pl-3 text-[12.5px] text-white shadow-[0_12px_30px_-10px_rgba(38,18,77,.5)] min-[821px]:rounded-full min-[821px]:text-[14px] min-[821px]:whitespace-nowrap"
            >
              <span className="grid size-[26px] flex-none place-items-center rounded-full bg-white">
                <HexMark className="block size-4" />
              </span>
              <b className="font-medium">{stages[active].proof}</b>
            </p>
          )}
        </div>
        <div
          ref={chainRef}
          className="absolute bottom-[max(18px,env(safe-area-inset-bottom))] left-1/2 w-[min(1180px,calc(100%-32px))] -translate-x-1/2 rounded-[12px] border border-[#e0dcf5] bg-white/95 px-[10px] py-3 opacity-0 shadow-[0_18px_50px_-18px_rgba(38,18,77,.35),0_2px_6px_rgba(38,18,77,.06)] backdrop-blur-[8px] min-[821px]:px-[14px] min-[821px]:pt-[18px] min-[821px]:pb-4"
        >
          <ChainStrip stages={stages} active={active} />
        </div>
        <Summary stages={stages} summary={summary} sumRef={sumRef} />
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
export function RouteMapChain({ stages, summary }: { stages: ChainStage[]; summary: ChainSummary }): JSX.Element {
  const headingId = useId();
  const capable = useSyncExternalStore(subscribeMotion, getImmersiveSnapshot, getServerSnapshot);
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);

  if (capable && !failed && stages.length === STAGE_COUNT) {
    return <ImmersiveChain stages={stages} summary={summary} headingId={headingId} onFail={onFail} />;
  }
  return <StaticChain stages={stages} headingId={headingId} />;
}
