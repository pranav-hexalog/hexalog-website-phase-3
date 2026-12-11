"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { comparison as ComparisonData } from "@/data/solutions/d2c";

type Mode = "with" | "without";

const RED = "rgb(214, 58, 84)";
const PURPLE = "rgb(75, 36, 146)";

/**
 * 04 — "With / Without Hexalog", mirroring hexalog.in (wayComparisonV2):
 * - the purple gradient wipes diagonally on/off over a red→black base (mask-position, 350ms);
 * - the yellow swash jumps between "The Traditional Way" and "The Hexalog Way";
 * - each card cross-fades its icon to a struck-out version while a red strike line draws across it;
 * - card texture swaps from the hex vector to a dot grid, and the text fades in with the new copy.
 */
export function WayComparison({ data }: { data: typeof ComparisonData }) {
  const [mode, setMode] = useState<Mode>("with");
  const without = mode === "without";

  const swash = (text: string) => (
    <span className="whitespace-nowrap">
      <span key={mode} className="wr-swash text-deep-purple">
        {text}
      </span>
    </span>
  );

  return (
    <section aria-labelledby="compare-heading" className="bg-lavender">
      <div className="relative isolate w-full overflow-hidden rounded-t-[24px]">
        {/* Red → black base, purple layer on top that wipes away diagonally. */}
        <div aria-hidden className="absolute inset-0 -z-20" style={{ background: "linear-gradient(143.82deg, rgb(179, 42, 44) 3.79%, rgb(0, 0, 0) 60.66%)" }} />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 transition-[mask-position] duration-[350ms] ease-in-out motion-reduce:transition-none"
          style={{
            background: "linear-gradient(143.82deg, rgb(88, 42, 179) 3.79%, rgb(38, 18, 77) 60.66%)",
            maskImage: "linear-gradient(to right bottom, rgb(0, 0, 0) 44%, transparent 56.5%)",
            maskSize: "230% 230%",
            maskRepeat: "no-repeat",
            maskPosition: without ? "100% 100%" : "0% 0%",
          }}
        />

        <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center gap-[clamp(28px,2.9vw,40px)] px-[clamp(20px,8.47vw,122px)] py-[clamp(48px,8.47vw,122px)]">
          {/* Toggle */}
          <div role="group" aria-label="Compare the traditional supply chain with Hexalog" className="flex items-center gap-1 rounded-full bg-white p-1">
            <button
              type="button"
              aria-pressed={without}
              onClick={() => setMode("without")}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-[7px] text-[14px] leading-[1.4] font-medium whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright max-[500px]:px-2.5 max-[500px]:text-[13px] ${
                without ? "text-white" : "text-[rgba(38,18,77,0.7)] hover:text-deep-purple"
              }`}
              style={without ? { backgroundColor: RED } : undefined}
            >
              <svg className="shrink-0" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" stroke={without ? "#fff" : "rgba(38,18,77,0.7)"} strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              Without Hexalog
            </button>
            <button
              type="button"
              aria-pressed={!without}
              onClick={() => setMode("with")}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-[7px] text-[14px] leading-[1.4] font-medium whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright max-[500px]:px-2.5 max-[500px]:text-[13px] ${
                without ? "text-[rgba(38,18,77,0.7)] hover:text-deep-purple" : "text-white"
              }`}
              style={without ? undefined : { backgroundColor: PURPLE }}
            >
              <svg className="shrink-0" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path d="M2 6.4 4.6 9 10 3.2" stroke={without ? "rgba(38,18,77,0.7)" : "#fff"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              With Hexalog
            </button>
          </div>

          <h2
            id="compare-heading"
            aria-live="polite"
            className="text-center font-display text-[40px] leading-[1.15] font-bold tracking-[-0.016em] text-white max-[1030px]:text-[32px] max-[700px]:text-[26px] max-[400px]:text-[22px]"
          >
            {without ? (
              <>
                {swash(data.heading.traditional)} vs {data.heading.hexalog}
              </>
            ) : (
              <>
                {data.heading.traditional} vs {swash(data.heading.hexalog)}
              </>
            )}
          </h2>

          <div className="relative w-full">
            <img
              src="/solutions/compare/hexanaut-peek-right.webp"
              alt=""
              aria-hidden
              className="pointer-events-none absolute top-[-50px] right-[-40px] z-10 h-[118px] w-auto select-none max-[1030px]:top-[-38px] max-[1030px]:right-[-24px] max-[1030px]:h-[92px] max-[700px]:hidden"
            />
            <ul className="grid w-full grid-cols-3 gap-px overflow-hidden rounded-[24px] p-px max-[1030px]:grid-cols-2 max-[700px]:grid-cols-1" style={{ backgroundColor: "rgb(224, 223, 230)" }}>
              {data.cards.map((card) => {
                const copy = card[mode];
                return (
                  <li key={card.icon} className="relative isolate flex min-h-[clamp(150px,11.6vw,186px)] flex-col overflow-hidden bg-white p-8 pl-[38px]">
                    {/* With: soft lilac gradient + hex vector. Without: dot grid. */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-300"
                      style={{ background: "linear-gradient(133.61deg, rgba(255,255,255,0.15) 41.46%, rgba(177,142,255,0.24) 81.36%)", opacity: without ? 0 : 1 }}
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-full transition-opacity duration-300"
                      style={{
                        backgroundImage: "url(/solutions/compare/dot-grid.svg)",
                        backgroundRepeat: "no-repeat",
                        backgroundPosition: "right center",
                        backgroundSize: "auto 100%",
                        maskImage: "linear-gradient(to left, rgb(0,0,0) 8%, transparent 50%)",
                        opacity: without ? 1 : 0,
                      }}
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[314px] max-w-full -scale-x-100 transition-opacity duration-300"
                      style={{
                        backgroundImage: "url(/solutions/compare/hex-vector.svg)",
                        backgroundRepeat: "repeat-y",
                        backgroundPosition: "-157px top",
                        opacity: without ? 0 : 0.6,
                      }}
                    />

                    <div className="relative size-[60px] shrink-0">
                      <img
                        src={`/solutions/compare/${card.icon}Strike.svg`}
                        alt=""
                        aria-hidden
                        width={60}
                        height={60}
                        className="absolute inset-0 size-full object-contain transition-opacity duration-300"
                        style={{ opacity: without ? 1 : 0 }}
                      />
                      <img
                        src={`/solutions/compare/${card.icon}.svg`}
                        alt=""
                        aria-hidden
                        width={60}
                        height={60}
                        className="absolute inset-0 size-full object-contain transition-opacity duration-300"
                        style={{ opacity: without ? 0 : 1 }}
                      />
                      {/* Red strike line drawing corner-to-corner across the icon. */}
                      <div
                        aria-hidden
                        className="pointer-events-none absolute top-14 left-14 -mt-[1.5px] h-[3px] w-[73.54px] origin-left rounded-full will-change-transform motion-reduce:transition-none"
                        style={{
                          background: RED,
                          transform: `rotate(225deg) scaleX(${without ? 1 : 0})`,
                          transition: without
                            ? "transform 420ms cubic-bezier(0.33, 1, 0.68, 1) 120ms"
                            : "transform 180ms cubic-bezier(0.33, 1, 0.68, 1)",
                        }}
                      />
                    </div>

                    <div key={mode} className="mt-[84px] flex animate-[fade-in_300ms_ease-out] flex-col gap-2 motion-reduce:animate-none">
                      <p className="text-[18px] leading-[1.4] font-bold tracking-[-0.01em] text-balance text-deep-purple">{copy.title}</p>
                      <p className="text-[16px] leading-[1.5] text-[rgba(38,18,77,0.65)]">{copy.body}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
