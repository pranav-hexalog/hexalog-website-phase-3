"use client";

import { Fragment, useState } from "react";
import { NotchedButton } from "@/components/ui/NotchedButton";

type Faq = { question: string; answer: string; placeholder?: boolean };

/** Light FAQ (white): heading + CTA on the left, accordion with +/× toggles on the right. */
export function HubFaq({ faqs, cta }: { faqs: Faq[]; cta: { label: string; href: string } }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section aria-labelledby="hub-faq-heading" className="bg-white px-5 py-16 lg:py-[120px]">
      <div className="mx-auto flex max-w-[1080px] flex-col gap-10 lg:flex-row lg:justify-between">
        <div className="flex shrink-0 flex-col items-start gap-6 lg:w-[309px]">
          <h2 id="hub-faq-heading" className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">
            Frequently asked questions
          </h2>
          <NotchedButton href={cta.href}>{cta.label}</NotchedButton>
        </div>
        <div className="flex w-full max-w-[663px] flex-col">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            const id = `hub-faq-${i}`;
            return (
              <Fragment key={f.question}>
                {i > 0 && <span aria-hidden className="h-px bg-line-soft" />}
                <div className="py-5 first:pt-0">
                  <h3>
                    <button
                      id={`${id}-button`}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${id}-panel`}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="flex w-full items-center gap-4 text-left text-[18px] leading-[1.4] font-semibold text-purple-cta focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-bright"
                    >
                      <span className="flex-1">{f.question}</span>
                      <span aria-hidden className={`text-[20px] leading-none font-normal transition-transform duration-200 ${isOpen ? "rotate-45" : ""}`}>+</span>
                    </button>
                  </h3>
                  <div className="collapsible" data-open={isOpen}>
                    <div inert={!isOpen}>
                      <p id={`${id}-panel`} role="region" aria-labelledby={`${id}-button`} className={`pt-3 text-[15px] leading-[1.55] ${f.placeholder ? "text-muted italic" : "text-ink"}`}>
                        {f.answer}
                      </p>
                    </div>
                  </div>
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
}
