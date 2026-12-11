"use client";

import { useEffect, useRef, useState } from "react";

/* eslint-disable @next/next/no-img-element */

type Props = {
  id: string;
  heading: string;
  intro: string;
  children: React.ReactNode;
  /** Show the scroll-progress bar under the rail (Industry Insights). */
  progress?: boolean;
  empty?: boolean;
};

/**
 * Heading row with round prev/next buttons, then a horizontally scrolling card rail that starts on
 * the 1200px column and bleeds off the right edge (as in Figma).
 */
export function CardRail({ id, heading, intro, children, progress = false, empty = false }: Props) {
  const rail = useRef<HTMLUListElement>(null);
  const [p, setP] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setP(max > 0 ? el.scrollLeft / max : 1);
      setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2 });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [children]);

  const step = (dir: 1 | -1) => {
    const el = rail.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 24), behavior: "smooth" });
  };

  const btn =
    "flex size-11 items-center justify-center rounded-full border-[0.5px] border-black/10 bg-white transition-[opacity,background-color] hover:bg-lavender disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright";

  return (
    <div>
      <div className="mx-auto flex max-w-[1200px] items-end justify-between gap-6 px-5 min-[1240px]:px-0">
        <div className="flex flex-col gap-2">
          <h2 id={id} className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">{heading}</h2>
          <p className="max-w-[640px] text-[16px] leading-[1.5] text-ink">{intro}</p>
        </div>
        <div className="hidden shrink-0 gap-3 sm:flex">
          <button type="button" aria-label={`Previous ${heading}`} onClick={() => step(-1)} disabled={edges.start || empty} className={btn}>
            <img src="/blog/icons/arrow-left.svg" alt="" className="size-5" />
          </button>
          <button type="button" aria-label={`Next ${heading}`} onClick={() => step(1)} disabled={edges.end || empty} className={btn}>
            <img src="/blog/icons/arrow-right.svg" alt="" className="size-5" />
          </button>
        </div>
      </div>

      {empty ? (
        <p className="mx-auto mt-8 max-w-[1200px] px-5 text-[16px] text-muted min-[1240px]:px-0">No matches. Try another word or topic.</p>
      ) : (
        <ul
          ref={rail}
          aria-labelledby={id}
          className="scrollbar-none mt-8 flex snap-x snap-mandatory scroll-px-[max(20px,calc((100vw-1200px)/2))] gap-6 overflow-x-auto px-[max(20px,calc((100vw-1200px)/2))]"
        >
          {children}
        </ul>
      )}

      {progress && !empty && (
        <div aria-hidden className="mx-auto mt-8 h-1 w-[200px] overflow-hidden rounded-sm bg-[#d9d6f2]">
          <div className="h-full rounded-sm bg-purple-cta transition-[width] duration-150" style={{ width: `${Math.max(33, p * 100)}%` }} />
        </div>
      )}
    </div>
  );
}
