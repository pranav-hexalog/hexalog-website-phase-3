"use client";

/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { NotchedButton } from "@/components/ui/NotchedButton";
import type { testimonials as TestimonialsData } from "@/data/solutions/d2c";
import { Highlight } from "./Highlight";

/** How long each testimonial stays before rotating to the next brand. */
const ROTATE_MS = 6000;

/**
 * Testimonials (spotlight): video + brand list on the left, quote panel on the right.
 * Rotates to the next brand every 6s; pauses while hovered/focused (browsers also pause it in
 * hidden tabs) and doesn't rotate at all for prefers-reduced-motion. Clicking a brand restarts the timer from there.
 */
export function Testimonials({ data }: { data: typeof TestimonialsData }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const t = data.items[active];
  const count = data.items.length;
  const bar = useRef<HTMLSpanElement>(null);
  const anim = useRef<Animation | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAutoplay(!reduce.matches);
    update();
    reduce.addEventListener("change", update);
    return () => reduce.removeEventListener("change", update);
  }, []);

  // The progress line doubles as the timer: it fills over ROTATE_MS, then we move to the next brand.
  useEffect(() => {
    const el = bar.current;
    if (!el || !autoplay || count < 2) return;
    const a = el.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: ROTATE_MS, easing: "linear", fill: "forwards" });
    a.onfinish = () => setActive((i) => (i + 1) % count);
    anim.current = a;
    return () => {
      a.onfinish = null;
      a.cancel();
    };
  }, [active, autoplay, count]);

  useEffect(() => {
    if (paused) anim.current?.pause();
    else if (anim.current?.playState === "paused") anim.current.play();
  }, [paused, active]);

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="bg-white px-5 py-16 lg:py-24"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="mx-auto max-w-[1200px]">
        <h2
          id="testimonials-heading"
          className="font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]"
        >
          {data.heading[0]}
          <Highlight className="px-0">{data.heading[1]}</Highlight>
          {data.heading[2]}
        </h2>

        <div className="mt-12 flex flex-col gap-6 lg:flex-row">
          {/* Left column */}
          <div className="flex shrink-0 flex-col gap-6 sm:flex-row lg:w-[384px] lg:flex-col">
            <a
              href={t.video?.href ?? "#"}
              aria-label={`Watch ${t.brand} video`}
              className="group relative h-[240px] overflow-hidden rounded-2xl bg-deep-purple sm:h-[280px] sm:flex-1 lg:flex-none"
            >
              {(t.video ?? data.items[0].video) && (
                <Image
                  src={(t.video ?? data.items[0].video)!.poster}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 384px, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              )}
              <span aria-hidden className="absolute inset-0 bg-linear-to-b from-[rgb(38_18_77/0.05)] from-30% to-[rgb(38_18_77/0.75)]" />
              <span aria-hidden className="absolute top-1/2 left-1/2 flex size-16 -translate-1/2 items-center justify-center transition-transform group-hover:scale-105">
                <img src="/solutions/testimonials/play.svg" alt="" className="absolute inset-0 size-16" />
                <span className="relative ml-1 text-[22px] font-bold text-purple-cta">▶</span>
              </span>
            </a>

            <div className="relative flex min-h-[296px] flex-col justify-end overflow-hidden rounded-2xl bg-lavender px-8 py-6 sm:flex-1 lg:flex-none">
              <img
                src="/solutions/testimonials/brand-card-shape.svg"
                alt=""
                aria-hidden
                className="pointer-events-none absolute top-[-3px] left-1/2 h-[306px] w-[386px] max-w-none -translate-x-1/2"
              />
              {t.logo && (
                <span
                  className="absolute"
                  style={t.logoBox ?? { top: 9, left: 12, width: 116, height: 116 }}
                >
                  <Image src={t.logo} alt={`${t.brand} logo`} fill sizes="240px" className="object-contain object-left" />
                </span>
              )}
              <div role="tablist" aria-label="Brands" className="relative flex flex-col">
                {data.items.map((item, i) => {
                  const selected = i === active;
                  return (
                    <button
                      key={item.brand}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      aria-controls="testimonial-panel"
                      onClick={() => setActive(i)}
                      className={`relative flex items-center justify-between border-b border-line-soft py-3.5 text-left text-[16px] leading-[22px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright ${
                        selected ? "font-semibold text-deep-purple" : "font-medium text-[#8c8c99] hover:text-deep-purple"
                      }`}
                    >
                      {item.brand}
                      {selected && <span aria-hidden className="size-2 bg-purple-cta" />}
                      {/* Progress to the next rotation */}
                      {/* Progress to the next rotation (animated in the effect above) */}
                      {selected && autoplay && count > 1 && (
                        <span ref={bar} aria-hidden className="absolute bottom-[-1px] left-0 h-0.5 w-full origin-left bg-purple-cta" style={{ transform: "scaleX(0)" }} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quote panel */}
          <div
            id="testimonial-panel"
            role="tabpanel"
            aria-live="polite"
            className="relative isolate min-h-[480px] flex-1 overflow-hidden rounded-2xl bg-lavender lg:h-[600px]"
          >
            <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-65">
              {/* Figma "Clouds under mission and vision" ×2. The top one sits in the quote's content frame
                  (x109 y98) at 113,−97 → 222,1 in the panel; both use the same image at 65% opacity. */}
              <div className="absolute top-px left-[222px] h-[578px] w-[570px] overflow-hidden">
                <Image src="/solutions/d2c/clouds-hero.png" alt="" width={3000} height={1688} sizes="1108px" className="absolute top-[-43.55%] left-[-90.7%] h-[107.9%] w-[194.28%] max-w-none" />
              </div>
              <div className="absolute bottom-0 left-0 h-[301px] w-full overflow-hidden">
                <Image src="/solutions/d2c/clouds-hero.png" alt="" width={3000} height={1688} sizes="1108px" className="absolute top-[-50.4%] left-0 h-[207.2%] w-[139.82%] max-w-none" />
              </div>
            </div>

            <span aria-hidden className="absolute top-0 left-0 flex size-[72px] items-start justify-center rounded-br-xl bg-deep-purple pt-2 text-[64px] leading-none font-bold text-accent-yellow">
              “
            </span>

            <figure key={active} className="flex h-full animate-[fade-in_400ms_ease-out] flex-col gap-7 px-6 pt-24 pb-8 sm:px-12 lg:pt-[98px] lg:pr-12 lg:pb-[62px] lg:pl-[109px] motion-reduce:animate-none">
              <blockquote
                className={`max-w-[600px] text-[22px] leading-[1.36] font-medium tracking-[-0.5px] sm:text-[28px] sm:leading-[38px] ${
                  t.placeholder ? "text-muted italic" : "text-deep-purple"
                }`}
              >
                {t.quote}
              </blockquote>
              {!t.placeholder && (
                <figcaption className="flex flex-wrap gap-1.5 text-[16px] leading-[22px]">
                  <span className="font-medium text-deep-purple">{t.name}</span>
                  <span className="text-[#8c8c99]">{t.role}</span>
                </figcaption>
              )}

              {(t.metric || t.video) && (
                <div className="mt-auto flex max-w-[636px] flex-wrap items-end justify-between gap-6">
                  {t.metric && (
                    <p className="flex flex-col gap-1.5 text-purple-cta">
                      <span className="font-display text-[44px] leading-[1.1] font-bold tracking-[-0.04em] sm:text-[58px]">{t.metric.value}</span>
                      <span className="text-eyebrow">{t.metric.label}</span>
                    </p>
                  )}
                  {t.video && <NotchedButton href={t.video.href}>Watch video</NotchedButton>}
                </div>
              )}
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
