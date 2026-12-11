"use client";

import Image from "next/image";
import { useState } from "react";
import type { brief as BriefData } from "@/data/blog";

/**
 * Pre-footer "Get the corridor brief": panorama card with a newsletter form, social pills and the
 * Hexanaut peeking over the top-right corner.
 * TODO: the form only shows a thank-you state; wire it to the real newsletter backend.
 */
export function CorridorBrief({ brief }: { brief: typeof BriefData }) {
  const [sent, setSent] = useState(false);
  return (
    <section aria-labelledby="brief-heading" className="bg-white px-5 pt-[clamp(120px,16vw,156px)] pb-24 max-sm:px-4">
      <div className="relative mx-auto w-full max-w-[1287px]">
        <div className="relative overflow-hidden rounded-xl border-[0.5px] border-black/10 px-6 py-14 sm:px-[79.5px] lg:h-[453px] lg:pt-[120px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/solutions/d2c/prefooter-pano.webp" alt="" aria-hidden loading="lazy" className="pointer-events-none absolute inset-0 size-full object-cover object-bottom" />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#3d1984ad] to-[#4f26992b] blur-[50px]" />
          <div className="relative flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col items-start gap-5">
              <h2 id="brief-heading" className="text-display max-w-[620px] text-white">{brief.title}</h2>
              <p className="max-w-[520px] text-[18px] leading-[1.5] text-white/90">{brief.body}</p>
              {sent ? (
                <p role="status" className="rounded-lg bg-white/85 px-5 py-3.5 text-[16px] font-medium text-deep-purple">Thanks, you’re on the list.</p>
              ) : (
                <form
                  className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSent(true);
                  }}
                >
                  <label htmlFor="brief-email" className="sr-only">Work email</label>
                  <input
                    id="brief-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Work email"
                    className="h-[52px] w-full rounded-lg border border-white/55 bg-white/75 px-[18px] text-[16px] text-deep-purple outline-none placeholder:text-[#3d3434]/50 focus:border-white focus:bg-white sm:w-[380px]"
                  />
                  <button type="submit" className="h-[52px] rounded-lg bg-accent-yellow px-6 text-[14px] font-medium text-deep-purple transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                    Subscribe
                  </button>
                </form>
              )}
            </div>
            <div className="flex flex-col gap-3.5">
              <p className="text-[20px] leading-[1.5] font-semibold text-white">Follow us for more</p>
              <ul className="flex max-w-[260px] flex-wrap gap-2.5">
                {brief.socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} className="inline-block rounded-full border border-white/60 bg-white px-4 py-[9px] text-[14px] leading-[1.2] font-medium text-[#918787] transition-colors hover:text-deep-purple">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div aria-hidden className="pointer-events-none absolute z-10 top-[-182px] right-[3%] size-[clamp(160px,23vw,297px)] animate-[hexu-float_4s_ease-in-out_infinite] max-sm:top-[-130px] motion-reduce:animate-none">
          <Image src="/blog/hero/hexu-brief.png" alt="" fill sizes="297px" className="object-contain" />
        </div>
      </div>
    </section>
  );
}
