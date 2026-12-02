"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { FaqCategory } from "@/data/faq";
import { track } from "@/lib/analytics";
import { matchesQuery } from "@/lib/slug";
import { SearchField } from "@/components/ui/SearchField";
import { FaqAccordion, type Feedback } from "./FaqAccordion";

const FEEDBACK_KEY = "hexalog:faq-feedback";

type Props = {
  categories: FaqCategory[];
  /** Question ids expanded on first render (Figma shows the first one open). */
  defaultOpen?: string[];
  /** Desktop: stop the sticky rail this many px before the end of the list (clears page art). */
  railStopOffset?: number;
};

export function FaqExplorer({ categories, defaultOpen = [], railStopOffset = 0 }: Props) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(defaultOpen));
  const [activeId, setActiveId] = useState(categories[0]?.id);
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const sectionRefs = useRef(new Map<string, HTMLElement>());
  const railRef = useRef<HTMLDivElement>(null);
  const clickScrolling = useRef(false);

  const filtered = useMemo(
    () =>
      categories
        .map((c) => ({
          ...c,
          items: c.items.filter((i) => matchesQuery(deferredQuery, i.question, i.placeholder ? "" : i.answer, c.label)),
        }))
        .filter((c) => c.items.length > 0),
    [categories, deferredQuery],
  );
  const resultCount = filtered.reduce((n, c) => n + c.items.length, 0);

  // Restore feedback + honour #question-id deep links.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(FEEDBACK_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
      if (saved) setFeedback(JSON.parse(saved));
    } catch {}

    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (!hash) return;
    const isQuestion = categories.some((c) => c.items.some((i) => i.id === hash));
    if (isQuestion) {
      setOpenIds((prev) => new Set(prev).add(hash));
      requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    }
  }, [categories]);

  // Report searches (debounced via deferred value).
  useEffect(() => {
    if (!deferredQuery.trim()) return;
    const t = setTimeout(() => track({ name: "faq_search", query: deferredQuery.trim(), results: resultCount }), 600);
    return () => clearTimeout(t);
  }, [deferredQuery, resultCount]);

  // Scroll-spy: the active category is the last section whose top has passed
  // the line just under the sticky header (falls back to the first section).
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (clickScrolling.current) return;
      const line = window.innerHeight * 0.3;
      let current = filtered[0]?.id;
      for (const c of filtered) {
        const el = sectionRefs.current.get(c.id);
        if (el && el.getBoundingClientRect().top <= line) current = c.id;
      }
      if (current) setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [filtered]);

  // Keep the active chip visible in the horizontal (mobile) rail.
  useEffect(() => {
    const rail = railRef.current;
    const chip = rail?.querySelector<HTMLElement>(`[data-rail="${activeId}"]`);
    if (!rail || !chip || rail.scrollWidth <= rail.clientWidth) return;
    rail.scrollTo({ left: chip.offsetLeft - 16, behavior: "smooth" });
  }, [activeId]);

  const goTo = useCallback((id: string) => {
    setActiveId(id);
    clickScrolling.current = true;
    sectionRefs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => (clickScrolling.current = false), 800);
  }, []);

  const toggle = useCallback((id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const giveFeedback = useCallback((questionId: string, value: Feedback) => {
    setFeedback((prev) => {
      const next = { ...prev, [questionId]: value };
      try {
        localStorage.setItem(FEEDBACK_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    track({ name: "faq_feedback", questionId, helpful: value === "yes" });
  }, []);

  const visibleIds = new Set(filtered.map((c) => c.id));

  return (
    <>
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Search for a question…"
        label="Search frequently asked questions"
        resultSummary={query ? `${resultCount} question${resultCount === 1 ? "" : "s"} found` : undefined}
      />

      <div className="mt-8 flex flex-col gap-8 lg:mt-12 lg:flex-row lg:items-start lg:gap-12">
        {/* Category rail — sticky column on desktop, scrollable chip row on mobile. */}
        <div
          className="contents lg:block lg:w-[260px] lg:shrink-0 lg:self-stretch lg:pb-[var(--rail-stop)]"
          style={{ "--rail-stop": `${railStopOffset}px` } as React.CSSProperties}
        >
          <nav
            aria-label="FAQ categories"
            className="sticky top-[60px] z-20 -mx-5 bg-lavender/95 px-5 py-3 backdrop-blur lg:top-[96px] lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
          >
            <p className="text-eyebrow mb-2 hidden text-muted lg:block">Categories</p>
            <div ref={railRef} className="scrollbar-none flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
              {categories.map((c) => {
                const active = c.id === activeId;
                const disabled = !visibleIds.has(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-rail={c.id}
                    disabled={disabled}
                    aria-current={active ? "true" : undefined}
                    onClick={() => goTo(c.id)}
                    className={`shrink-0 rounded-lg border px-4 py-3 text-left text-[14px] leading-[1.2] font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40 lg:w-full ${
                      active
                        ? "border-purple-cta bg-purple-cta text-white"
                        : "border-line bg-white text-deep-purple enabled:hover:border-purple-cta/50 enabled:hover:bg-lavender"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-14">
          {filtered.map((category) => (
            <section
              key={category.id}
              id={category.id}
              data-category={category.id}
              aria-labelledby={`${category.id}-heading`}
              ref={(el) => {
                if (el) sectionRefs.current.set(category.id, el);
                else sectionRefs.current.delete(category.id);
              }}
              className="scroll-mt-36 lg:scroll-mt-24"
            >
              <h2 id={`${category.id}-heading`} className="text-title-lg text-deep-purple">
                {category.label}
              </h2>
              <div className="mt-3 flex flex-col gap-3">
                {category.items.map((item) => (
                  <FaqAccordion
                    key={item.id}
                    item={item}
                    open={openIds.has(item.id)}
                    onToggle={() => toggle(item.id)}
                    feedback={feedback[item.id]}
                    onFeedback={(v) => giveFeedback(item.id, v)}
                  />
                ))}
              </div>
            </section>
          ))}

          {filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-line-strong bg-white px-6 py-12 text-center">
              <p className="text-title-lg text-deep-purple">No questions match “{query}”</p>
              <p className="mt-2 text-[15px] text-muted">
                Try a different keyword, or ask our team at{" "}
                <a href="mailto:customer.support@hexalog.in" className="font-medium text-purple-cta hover:underline">
                  customer.support@hexalog.in
                </a>
                .
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-5 rounded-full border border-line-strong px-4 py-2 text-[14px] font-medium text-deep-purple hover:bg-lavender"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
