"use client";

import Link from "next/link";
import type { FaqItem } from "@/data/faq";

export type Feedback = "yes" | "no";

type Props = {
  item: FaqItem;
  open: boolean;
  onToggle: () => void;
  feedback?: Feedback;
  onFeedback: (value: Feedback) => void;
};

/** FAQ/Question Accordion — answer, one contextual link, "Was this helpful?". */
export function FaqAccordion({ item, open, onToggle, feedback, onFeedback }: Props) {
  const panelId = `${item.id}-panel`;
  const buttonId = `${item.id}-button`;

  return (
    <div
      id={item.id}
      className={`scroll-mt-28 overflow-hidden rounded-xl border bg-white transition-[border-color,box-shadow] duration-200 ${
        open ? "border-line shadow-[0_8px_24px_-12px_rgb(75_36_146/0.18)]" : "border-line hover:border-purple-cta/40"
      }`}
    >
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center gap-6 px-5 py-[18px] text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple-bright sm:px-6 sm:py-[22px]"
        >
          <span className="flex-1 text-[17px] leading-[1.5] font-medium
           text-deep-purple sm:text-[20px]">
            {item.question}
          </span>
          <span aria-hidden className="relative size-[14px] shrink-0 text-purple-cta">
            <span className="absolute top-1/2 left-0 h-[2px] w-full -translate-y-1/2 rounded-full bg-current" />
            <span
              className={`absolute top-0 left-1/2 h-full w-[2px] -translate-x-1/2 rounded-full bg-current transition-transform duration-200 ${
                open ? "scale-y-0" : "scale-y-100"
              }`}
            />
          </span>
        </button>
      </h3>

      <div className="collapsible" data-open={open}>
        <div inert={!open}>
          <div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            className="flex flex-col gap-5 border-t border-line p-5 sm:p-6"
          >
            <p className={`text-[16px] leading-[1.5] ${item.placeholder ? "text-muted italic" : "text-ink"}`}>
              {item.answer}
            </p>

            {item.link && (
              <Link
                href={item.link.href}
                className="self-start text-[14px] leading-[1.2] font-medium text-purple-cta hover:underline"
              >
                {item.link.label}
              </Link>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <p className="flex-1 text-[14px] leading-[1.5] text-muted" aria-live="polite">
                {feedback ? "Thanks for your feedback!" : "Was this helpful?"}
              </p>
              {(["Yes", "No"] as const).map((label) => {
                const value = label.toLowerCase() as Feedback;
                const selected = feedback === value;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onFeedback(value)}
                    className={`rounded-full border px-3.5 py-1.5 text-[14px] leading-[1.2] font-medium transition-colors ${
                      selected
                        ? "border-purple-cta bg-purple-cta text-white"
                        : "border-line-strong text-deep-purple hover:border-purple-cta hover:bg-lavender"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
