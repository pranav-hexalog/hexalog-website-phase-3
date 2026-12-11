"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";

const certifications = [
  { src: "/images/certifications/jc-trans.webp", alt: "JC Trans premium member" },
  { src: "/images/certifications/fiata.webp", alt: "FIATA individual member" },
  { src: "/images/certifications/iso-2018.webp", alt: "ISO 45001:2018 certified" },
  { src: "/images/certifications/iso-14001-2015.webp", alt: "ISO 14001:2015 certified" },
  { src: "/images/certifications/iso-9001-2015.webp", alt: "ISO 9001:2015 certified" },
  { src: "/images/certifications/gla.webp", alt: "Global Logistics Alliance member" },
  { src: "/images/certifications/mopsw.webp", alt: "MoPSW certified" },
];

const VISIBLE = 5; // slots in view, each 20% wide
const STEP_MS = 3000;
const SLIDE_MS = 700;

/**
 * Footer certification badges (as on hexalog.in): five slots in view, stepping one slot every 3s.
 * The middle three are sharp; the outer two are blurred and faded. The list is rendered twice so
 * the loop can jump back to the start without a visible seam.
 */
export function CertificationCarousel() {
  const n = certifications.length;
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setAnimate(true);
      setIndex((i) => i + 1);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, []);

  // After sliding onto the duplicate copy's first badge, snap back to the original without animating.
  useEffect(() => {
    if (index < n) return;
    const id = window.setTimeout(() => {
      setAnimate(false);
      setIndex((i) => i - n);
    }, SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [index, n]);

  const items = [...certifications, ...certifications];

  return (
    <div className="relative ml-auto w-full max-w-[720px] flex-1 overflow-hidden" aria-label="Certifications and memberships">
      <ul
        className="m-0 flex list-none p-0"
        style={{
          transform: `translateX(calc(${-index * (100 / VISIBLE)}%))`,
          transition: animate ? `transform ${SLIDE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)` : "none",
        }}
      >
        {items.map((c, i) => {
          const sharp = i > index && i < index + VISIBLE - 1;
          return (
            <li
              key={i}
              aria-hidden={i >= n || undefined}
              className={`flex shrink-0 grow-0 justify-center ${sharp ? "" : "opacity-50 blur-[2.6px]"}`}
              style={{ flexBasis: `${100 / VISIBLE}%`, transition: "filter 700ms ease-out, opacity 700ms ease-out" }}
            >
              <img
                src={c.src}
                alt={i < n ? c.alt : ""}
                width={425}
                height={425}
                loading="lazy"
                decoding="async"
                className="block aspect-square w-[66%] max-w-[90px] object-contain"
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
