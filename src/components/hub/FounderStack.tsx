"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Highlight } from "@/components/solutions/Highlight";
import type { Founder } from "@/data/services";

type Data = { heading: readonly [string, string]; intro: string; quote: string; people: Founder[] };

/** Scroll distance (px) over which the cards gather; the pin itself lasts 900px (see the h-[calc] below), as on hexalog.in/about. */
const TRAVEL = 600;

/**
 * "Hear from our founders" — same interaction as hexalog.in/about "The First To Believe":
 * the section pins; scrolling slides the lead card (first in data) to the right-most slot while the
 * others tuck in behind it (each 12px further left, scale −4.5% per step, captions fade out);
 * the lead founder's quote then fades up on the left. Desktop only; mobile and reduced motion get
 * the plain card row with the quote below.
 */
export function FounderStack({ data }: { data: Data }) {
  const pin = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const captions = useRef<(HTMLSpanElement | null)[]>([]);
  const quote = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const lead = data.people[0];

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let geo: { left: number; width: number }[] = [];
    let raf = 0;

    const clear = () => {
      cards.current.forEach((c) => c && (c.style.transform = ""));
      captions.current.forEach((c) => c && (c.style.opacity = ""));
      if (quote.current) quote.current.style.cssText = "";
    };
    const measure = () => {
      clear();
      geo = cards.current.map((c) => ({ left: c?.offsetLeft ?? 0, width: c?.offsetWidth ?? 0 }));
      // Centre the pinned content on screen. A full-height pinned box would leave its empty half under the cards once the pin ends.
      if (box.current) box.current.style.top = mq.matches ? `${Math.max(0, (innerHeight - box.current.offsetHeight) / 2)}px` : "";
    };
    const update = () => {
      raf = 0;
      const el = pin.current;
      if (!el || !mq.matches) return clear();
      const lin = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / TRAVEL));
      const p = Math.sin((lin * Math.PI) / 2); // ease-out, like the About page scrub
      const last = geo[geo.length - 1].left;
      cards.current.forEach((c, i) => {
        if (!c) return;
        const s = 1 - 0.045 * i;
        const tx = (last - 12 * i - geo[i].left - (geo[i].width * (1 - s)) / 2) * p;
        c.style.transform = `translateX(${tx}px) scale(${1 - (1 - s) * p})`;
        const cap = captions.current[i];
        if (cap && i > 0) cap.style.opacity = String(Math.max(0, 1 - p * 1.5));
      });
      const q = Math.min(1, Math.max(0, (p - 0.45) / 0.55));
      if (quote.current) {
        quote.current.style.opacity = String(q);
        quote.current.style.transform = `translateY(${(1 - q) * 24}px)`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      update();
    };
    onResize();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    mq.addEventListener("change", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      mq.removeEventListener("change", onResize);
    };
  }, []);

  return (
    <section aria-labelledby="founders-heading" className="bg-lavender px-5">
      {/* Pin spacer: viewport + PIN px of scroll on desktop. */}
      <div ref={pin} className="relative lg:motion-safe:h-[calc(100svh+900px)]">
        <div ref={box} className="mx-auto flex max-w-[1200px] flex-col gap-14 py-16 lg:py-[120px] lg:motion-safe:sticky lg:motion-safe:top-0 lg:motion-safe:py-10">
          <div className="mx-auto flex max-w-[560px] flex-col items-center gap-3 text-center">
            <h2 id="founders-heading" className="font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">
              {data.heading[0]}
              <Highlight>{data.heading[1]}</Highlight>
            </h2>
            <p className="text-[16px] leading-[1.5] text-ink">{data.intro}</p>
          </div>

          <div className="relative flex flex-col lg:block">
            <figure
              ref={quote}
              className="order-last grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 max-lg:mt-10 lg:motion-safe:pointer-events-none lg:motion-safe:absolute lg:motion-safe:inset-y-0 lg:motion-safe:left-0 lg:motion-safe:w-[58%] lg:motion-safe:content-center lg:motion-safe:opacity-0 lg:motion-reduce:mt-10"
            >
              <span aria-hidden className="pt-[0.28em] font-serif text-[56px] leading-[0.5] text-purple-cta/20 lg:text-[80px]">“</span>
              <span className="flex flex-col gap-6">
                <blockquote className="font-display text-[22px] leading-[1.35] font-bold tracking-[-0.01em] text-purple-cta lg:text-[32px]">{data.quote}</blockquote>
                <figcaption>
                  <span className="block font-display text-[16px] leading-[1.3] font-bold text-deep-purple">{lead.name}</span>
                  <span className="block text-[14px] leading-[1.5] text-muted">{lead.role}, Hexalog</span>
                </figcaption>
              </span>
            </figure>

            <ul className="relative z-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
              {data.people.map((p, i) => (
                <li
                  key={p.name}
                  ref={(el) => {
                    cards.current[i] = el;
                  }}
                  className="flex origin-center flex-col gap-4 will-change-transform"
                  style={{ zIndex: data.people.length - i }}
                >
                  <span className="relative block aspect-[2/3] overflow-hidden rounded-xl bg-[#d9d9d9] shadow-[0_10px_30px_rgb(38_18_77/0.16)]">
                    <Image src={p.photo} alt={`${p.name}, ${p.role} of Hexalog`} fill sizes="(min-width: 1024px) 282px, 50vw" className="object-cover" />
                  </span>
                  <span
                    ref={(el) => {
                      captions.current[i] = el;
                    }}
                    className="flex flex-col gap-0.5"
                  >
                    <span className="text-[18px] leading-6 font-semibold text-deep-purple">{p.name}</span>
                    <span className="text-[14px] leading-5 text-muted">{p.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
