"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

/** How long each article stays before the carousel moves on (same as Testimonials). */
const ROTATE_MS = 6000;
import type { LatestArticle } from "@/data/blog";

/**
 * "Latest articles": auto-rotating carousel, one 1200×440 card at a time (cover left, copy right).
 * Advances every 6s; the active dot fills as the timer. Pauses on hover/focus, and doesn't
 * rotate at all for prefers-reduced-motion. Clicking a dot jumps there and restarts the timer.
 */
export function LatestSlider({ heading, intro, items }: { heading: string; intro: string; items: LatestArticle[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const a = items[i];

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(mq.matches);
    mq.addEventListener("change", update);
    const t = setTimeout(update, 0);
    return () => {
      clearTimeout(t);
      mq.removeEventListener("change", update);
    };
  }, []);
  const auto = !reduce && items.length > 1;
  return (
    <section
      aria-labelledby="latest-heading"
      className="bg-lavender px-5 py-16 lg:pt-24 lg:pb-24"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="mx-auto max-w-[1200px]">
        <h2 id="latest-heading" className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">{heading}</h2>
        <p className="mt-2 max-w-[560px] text-[16px] leading-[1.5] text-ink">{intro}</p>

        <article
          key={i}
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${items.length}`}
          className="mt-8 grid animate-[fade-in_400ms_ease-out] overflow-hidden rounded-2xl border-[0.5px] border-black/10 bg-white motion-reduce:animate-none lg:h-[440px] lg:grid-cols-2"
        >
          <div className="relative aspect-[600/440] lg:aspect-auto">
            <Image src={a.image} alt="" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col items-start justify-center gap-5 p-6 sm:p-12">
            <p className="text-[12px] leading-[1.5] text-muted">{a.meta}</p>
            <h3 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[32px]">{a.title}</h3>
            <p className={`text-[16px] leading-[1.5] ${a.placeholder ? "text-muted italic" : "text-ink"}`}>{a.summary}</p>
            <Link
              href={a.href}
              className="group inline-flex items-center gap-2 rounded-lg bg-purple-cta px-5 py-3 text-[14px] leading-[1.2] font-medium text-white transition-colors hover:bg-deep-purple focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-bright"
            >
              Read article
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/blog/icons/arrow-right-white.svg" alt="" aria-hidden className="size-5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </article>

        <div role="tablist" aria-label="Latest articles" className="mt-8 flex justify-center gap-2">
          {items.map((it, n) => (
            <button
              key={it.title}
              type="button"
              role="tab"
              aria-selected={n === i}
              aria-label={`Show article ${n + 1}`}
              onClick={() => setI(n)}
              className={`relative h-2 overflow-hidden rounded-full transition-[width,background-color] duration-300 ${
                n === i ? `w-7 ${auto ? "bg-[#c9c4ee]" : "bg-purple-cta"}` : "w-2 bg-[#c9c4ee] hover:bg-periwinkle"
              }`}
            >
              {/* Timer: fills over ROTATE_MS, then advances to the next article. */}
              {n === i && auto && (
                <span
                  key={i}
                  aria-hidden
                  className="absolute inset-0 origin-left animate-[dot-fill_linear_forwards] rounded-full bg-purple-cta"
                  style={{ animationDuration: `${ROTATE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                  onAnimationEnd={() => setI((x) => (x + 1) % items.length)}
                />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
