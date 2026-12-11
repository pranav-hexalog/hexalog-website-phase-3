"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef } from "react";
import type { oms as OmsData } from "@/data/solutions/d2c";
import { Highlight } from "./Highlight";

/** Each stacked screen sticks this far below the previous one, so the edges peek out. */
const PEEK = 22;
/** How much a screen shrinks for every screen stacked on top of it. */
const SHRINK = 0.045;

/**
 * Hexalog OMS — product screens in a lilac device frame that stack on scroll:
 * each screen sticks a little lower than the last, the next slides up over it, and the ones
 * underneath shrink slightly and take a faint purple tint. Screens are sized to fit the viewport
 * so the whole stack is visible, and the finished stack holds briefly before scrolling away.
 */
export function OmsShowcase({ data }: { data: typeof OmsData }) {
  const wrappers = useRef<(HTMLDivElement | null)[]>([]);
  const frames = useRef<(HTMLDivElement | null)[]>([]);
  const tints = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const ws = wrappers.current;
      // How far each screen (from the 2nd on) has slid over the one before it: 0 → 1.
      const covered = ws.map((el, i) => {
        if (!el || i === 0) return 0;
        const stickyTop = parseFloat(getComputedStyle(el).top) || 0;
        const height = el.offsetHeight || 1;
        const dist = el.getBoundingClientRect().top - stickyTop;
        return Math.min(1, Math.max(0, 1 - dist / height));
      });
      frames.current.forEach((frame, i) => {
        if (!frame) return;
        const above = covered.slice(i + 1).reduce((a, b) => a + b, 0);
        frame.style.transform = `scale(${1 - SHRINK * above})`;
        const tint = tints.current[i];
        if (tint) tint.style.opacity = String(0.22 * Math.min(1, above));
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    // overflow-clip (not hidden) so the sticky screens still stick.
    <section aria-labelledby="oms-heading" className="overflow-clip bg-purple-cta px-4 pt-16 pb-12 lg:pt-[92px] lg:pb-16">
      <h2
        id="oms-heading"
        className="mx-auto max-w-[1208px] text-center font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-white sm:text-[40px] xl:max-w-none xl:whitespace-nowrap"
      >
        <Highlight>{data.highlight}</Highlight>
        {data.heading}
      </h2>

      {/* pb = how long the finished stack stays pinned before the section scrolls away. */}
      <div className="mt-12 lg:mt-[110px]">
        {data.screens.map((screen, i) => (
          <Fragment key={i}>
          {/* Spacer, not margin: a sticky element's margin counts against its container, which
              made earlier screens unstick before the last one arrived. */}
          {i > 0 && <div aria-hidden className="h-[45vh]" />}
          <div
            ref={(el) => {
              wrappers.current[i] = el;
            }}
            className="sticky"
            style={{ top: `calc(110px + ${i * PEEK}px)` }}
          >
            <div
              ref={(el) => {
                frames.current[i] = el;
              }}
              className="relative mx-auto aspect-[1300/702] w-[min(100%,1300px,calc((100svh-260px)*1.852))] origin-top overflow-hidden rounded-[14px] border-[clamp(8px,1.9vw,24.57px)] border-[#b094e4] bg-white shadow-[0_2.78px_86.83px_-23.62px_#c8cded] will-change-transform"
            >
              <Image
                src={screen.src}
                alt={screen.alt}
                fill
                sizes="(min-width: 1332px) 1251px, 94vw"
                className="object-cover object-top"
              />
              {/* Inner white rim */}
              <span aria-hidden className="absolute inset-0 rounded-[14px] border-[clamp(4px,0.85vw,11.11px)] border-white/45" />
              {/* Purple tint, raised as later screens cover this one */}
              <span
                aria-hidden
                ref={(el) => {
                  tints.current[i] = el;
                }}
                className="pointer-events-none absolute inset-0 bg-purple-cta opacity-0"
              />
            </div>
          </div>
          </Fragment>
        ))}
        {/* Room below the last screen so it can pin like the others (padding wouldn't count). */}
        <div aria-hidden className="h-[22vh]" />
      </div>
    </section>
  );
}
