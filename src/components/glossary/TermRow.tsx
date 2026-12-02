"use client";

import Link from "next/link";
import type { GlossaryTerm } from "@/data/glossary";

type Props = {
  term: GlossaryTerm;
  open: boolean;
  onToggle: () => void;
  onRelatedTerm: (label: string) => void;
  last?: boolean;
};

function Block({ heading, children, muted }: { heading: string; children: React.ReactNode; muted?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-[17px] leading-6 font-semibold tracking-[0.01em] text-purple-cta sm:text-[18px]">{heading}</h4>
      <p className={`text-[16px] leading-[1.5] ${muted ? "text-muted italic" : "text-ink"}`}>{children}</p>
    </div>
  );
}

/** Glossary/Term List Row — term left, topic right, expands in place. */
export function TermRow({ term, open, onToggle, onRelatedTerm, last }: Props) {
  const panelId = `${term.id}-panel`;
  const buttonId = `${term.id}-button`;
  const name = term.shortName ?? term.title;

  return (
    <div id={term.id} className={`scroll-mt-28 ${last ? "" : "border-b border-dashed border-line-soft"}`}>
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="group flex w-full items-center gap-3 py-[18px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright sm:gap-6"
        >
          <span
            className={`flex-1 transition-colors ${
              open
                ? "font-display text-[20px] leading-6 font-bold text-purple-cta sm:text-[22px]"
                : "text-[15px] leading-6 font-medium text-deep-purple group-hover:text-purple-cta sm:text-[16px]"
            }`}
          >
            {term.title}
          </span>
          <span className="shrink-0 text-[13px] leading-[1.5] text-muted sm:text-[14px]">{term.topic}</span>
          <span aria-hidden className="relative size-[11px] shrink-0 text-muted">
            <span className="absolute top-1/2 left-0 h-[1.5px] w-full -translate-y-1/2 rounded-full bg-current" />
            <span
              className={`absolute top-0 left-1/2 h-full w-[1.5px] -translate-x-1/2 rounded-full bg-current transition-transform duration-200 ${
                open ? "scale-y-0" : "scale-y-100"
              }`}
            />
          </span>
        </button>
      </h3>

      <div className="collapsible" data-open={open}>
        <div inert={!open}>
          <div id={panelId} role="region" aria-labelledby={buttonId} className="flex flex-col gap-6 pt-1 pb-7">
            <Block heading={`What is ${name}?`} muted={term.placeholder}>
              {term.definition}
            </Block>
            {term.inPractice && <Block heading="How does it work in practice?">{term.inPractice}</Block>}
            {term.chinaIndia && <Block heading="When does it come up on a China–India shipment?">{term.chinaIndia}</Block>}

            {(term.relatedTerms?.length || term.usageLink) && (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
                {term.relatedTerms?.length ? (
                  <div className="flex flex-1 flex-col gap-2">
                    <p className="text-[12px] leading-[1.2] font-semibold tracking-[0.06em] text-link-soft">Related Terms</p>
                    <ul className="flex flex-wrap gap-2">
                      {term.relatedTerms.map((label) => (
                        <li key={label}>
                          <button
                            type="button"
                            onClick={() => onRelatedTerm(label)}
                            className="rounded-full border border-line-strong bg-white px-4 py-2 text-[14px] leading-[1.2] font-medium text-purple-cta transition-colors hover:border-purple-cta hover:bg-lavender"
                          >
                            {label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="flex-1" />
                )}
                {term.usageLink && (
                  <Link
                    href={term.usageLink.href}
                    className="shrink-0 text-[14px] leading-[1.2] font-medium text-purple-cta underline underline-offset-2 hover:no-underline"
                  >
                    {term.usageLink.label}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
