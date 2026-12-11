"use client";

/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import { Fragment, useState } from "react";
import { NotchedButton } from "@/components/ui/NotchedButton";
import type { SolutionFaq as Faq } from "@/data/solutions/d2c";

/** Dark FAQ block used on Solutions pages — single-column accordion with a flying Hexanaut. */
export function SolutionFaq({ faqs, cta }: { faqs: Faq[]; cta: { label: string; href: string } }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <section aria-labelledby="solution-faq-heading" className="bg-lavender">
      <div className="relative overflow-hidden rounded-t-[32px] bg-[linear-gradient(128.87deg,#582ab3_4.84%,#26124d_76.17%)] px-5 pt-16 pb-20 sm:rounded-t-[60px] lg:pt-[102px] xl:min-h-[1001px]">
        <div className="relative z-10 mx-auto flex max-w-[1080px] flex-col gap-10 lg:flex-row lg:justify-between">
          <div className="flex shrink-0 flex-col items-start gap-6 lg:w-[309px]">
            <h2
              id="solution-faq-heading"
              className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-[#e1e1fb] sm:text-[40px] sm:leading-[48px]"
            >
              Frequently asked questions
            </h2>
            <NotchedButton href={cta.href} variant="yellow">
              {cta.label}
            </NotchedButton>
          </div>

          <div className="flex w-full max-w-[663px] flex-col gap-6">
            {faqs.map((faq, i) => {
              const isOpen = open.has(i);
              const id = `solution-faq-${i}`;
              return (
                <Fragment key={faq.question}>
                  {i > 0 && <span aria-hidden className="h-px rounded-3xl bg-[#e1e1fb]/32" />}
                  <div>
                    <h3>
                      <button
                        id={`${id}-button`}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`${id}-panel`}
                        onClick={() => toggle(i)}
                        className="flex w-full items-center gap-4 text-left font-display text-[18px] leading-[30px] font-bold tracking-[-0.02em] text-[#e1e1fb] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-yellow sm:text-[20px]"
                      >
                        <span className="flex-1">{faq.question}</span>
                        <img
                          src="/solutions/faq/chevron.svg"
                          alt=""
                          aria-hidden
                          width={24}
                          height={24}
                          className={`size-6 shrink-0 transition-transform duration-200 ${isOpen ? "" : "-scale-y-100"}`}
                        />
                      </button>
                    </h3>
                    <div className="collapsible" data-open={isOpen}>
                      <div inert={!isOpen}>
                        <p
                          id={`${id}-panel`}
                          role="region"
                          aria-labelledby={`${id}-button`}
                          className={`pt-[15px] text-[16px] leading-6 ${faq.placeholder ? "text-[#fffae6]/70 italic" : "text-[#fffae6]"}`}
                        >
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </Fragment>
              );
            })}
          </div>
        </div>

        {/*
          Flying Hexanaut over a cloud, bottom-left (desktop only). Figma coordinates are on a 1440-wide
          frame; --u scales them up on wider screens so the cloud keeps hugging the left edge.
        */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-full [container-type:size] xl:block">
          <div className="absolute inset-0 [--u:max(1px,calc(100cqw/1440))]">
            <img
              src="/solutions/faq/mascot-cloud.svg"
              alt=""
              className="absolute max-w-none -scale-y-100 -rotate-[169.5deg]"
              style={{ left: "calc(-62 * var(--u))", bottom: "calc(-100.9 * var(--u))", width: "calc(639.44 * var(--u))", height: "calc(322.38 * var(--u))" }}
            />
            <img
              src="/solutions/faq/trail.svg"
              alt=""
              className="absolute max-w-none rotate-[12.92deg]"
              style={{ left: "calc(-155.5 * var(--u))", bottom: "calc(-249.2 * var(--u))", width: "calc(342 * var(--u))", height: "calc(401 * var(--u))" }}
            />
            <div
              className="absolute -rotate-[3.45deg]"
              style={{ left: "calc(73 * var(--u))", bottom: "calc(65 * var(--u))", width: "calc(340 * var(--u))", height: "calc(218 * var(--u))" }}
            >
              <Image src="/solutions/faq/hexu-flying.png" alt="" fill sizes="(min-width: 1440px) 24vw, 340px" className="object-cover" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
