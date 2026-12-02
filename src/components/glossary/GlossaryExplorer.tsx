"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { glossaryTopics, type GlossaryTerm, type GlossaryTopic } from "@/data/glossary";
import { track } from "@/lib/analytics";
import { matchesQuery } from "@/lib/slug";
import { SearchField } from "@/components/ui/SearchField";
import { TermRow } from "./TermRow";

type Tab = "All" | GlossaryTopic;
const tabs: Tab[] = ["All", ...glossaryTopics];

type Props = {
  terms: GlossaryTerm[];
  defaultOpen?: string[];
};

/** Line colour of the term list border, flattened onto white (#DBD3E9 = rgba(75,36,146,0.2)). */
const LINE = "#DBD3E9";

/**
 * Inverse-radius "flare" where the active tab's side curves into the list's top border.
 * Matches the Figma "Vector 3" tab shape.
 */
function TabFlare({ side }: { side: "left" | "right" }) {
  const at = side === "right" ? "100% 0" : "0 0";
  return (
    <span
      aria-hidden
      className={`absolute bottom-0 size-2.5 ${side === "right" ? "left-full" : "right-full"}`}
      style={{
        background: `radial-gradient(circle at ${at}, transparent 9.25px, ${LINE} 9.25px, ${LINE} 10.25px, white 10.25px)`,
      }}
    />
  );
}

export function GlossaryExplorer({ terms, defaultOpen = [] }: Props) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [tab, setTab] = useState<Tab>("All");
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(defaultOpen));

  const counts = useMemo(() => {
    const map = new Map<Tab, number>([["All", terms.length]]);
    for (const t of terms) map.set(t.topic, (map.get(t.topic) ?? 0) + 1);
    return map;
  }, [terms]);

  const visible = useMemo(
    () =>
      terms.filter(
        (t) =>
          (tab === "All" || t.topic === tab) &&
          matchesQuery(deferredQuery, t.title, t.topic, t.placeholder ? "" : t.definition, t.inPractice),
      ),
    [terms, tab, deferredQuery],
  );

  // Deep links: /glossary#bill-of-entry-boe opens and scrolls to that term.
  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (!hash || !terms.some((t) => t.id === hash)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync with URL hash after mount
    setOpenIds((prev) => new Set(prev).add(hash));
    requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
  }, [terms]);

  useEffect(() => {
    if (!deferredQuery.trim()) return;
    const t = setTimeout(
      () => track({ name: "glossary_search", query: deferredQuery.trim(), results: visible.length }),
      600,
    );
    return () => clearTimeout(t);
  }, [deferredQuery, visible.length]);

  const toggle = useCallback((id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const goToRelated = useCallback(
    (label: string) => {
      const needle = label.toLowerCase();
      const match =
        terms.find((t) => t.title.toLowerCase().startsWith(needle)) ??
        terms.find((t) => new RegExp(`\\b${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(t.title));
      if (!match) {
        setTab("All");
        setQuery(label);
        return;
      }
      setQuery("");
      setTab("All");
      setOpenIds((prev) => new Set(prev).add(match.id));
      requestAnimationFrame(() =>
        document.getElementById(match.id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    },
    [terms],
  );

  const firstTabActive = tab === tabs[0];

  return (
    <>
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Search a term… e.g. IGCR, Bill of Entry, SVB"
        label="Search the glossary"
        resultSummary={query ? `${visible.length} term${visible.length === 1 ? "" : "s"} found` : undefined}
      />

      <div className="mt-8 lg:mt-12">
        {/* Topic tabs */}
        <div className="scrollbar-none relative z-10 -mx-5 -mb-px overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <div role="tablist" aria-label="Filter by topic" className="flex w-max items-end gap-1 pt-1">
            {tabs.map((t) => {
              const active = t === tab;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="glossary-terms"
                  onClick={() => setTab(t)}
                  className={`relative rounded-t-[10px] px-3.5 py-2.5 text-[14px] leading-[1.2] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "border border-b-0 border-[#DBD3E9] bg-white text-deep-purple"
                      : "text-muted hover:text-deep-purple"
                  }`}
                >
                  {t}
                  <span className="sr-only"> ({counts.get(t) ?? 0} terms)</span>
                  {active && (
                    <>
                      {/* hide the last 10px of the side borders so the flares can take over */}
                      <span aria-hidden className="absolute -right-px bottom-0 h-2.5 w-px bg-white" />
                      <TabFlare side="right" />
                      {!firstTabActive && (
                        <>
                          <span aria-hidden className="absolute -left-px bottom-0 h-2.5 w-px bg-white" />
                          <TabFlare side="left" />
                        </>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Term list */}
        <div
          id="glossary-terms"
          role="tabpanel"
          aria-live="polite"
          className={`rounded-xl border border-line bg-white px-4 pt-6 pb-6 sm:px-6 sm:pt-8 sm:pb-[34px] ${
            firstTabActive ? "rounded-tl-none" : ""
          }`}
        >
          {visible.length > 0 ? (
            visible.map((term, i) => (
              <TermRow
                key={term.id}
                term={term}
                open={openIds.has(term.id)}
                onToggle={() => toggle(term.id)}
                onRelatedTerm={goToRelated}
                last={i === visible.length - 1}
              />
            ))
          ) : (
            <div className="px-2 py-12 text-center">
              <p className="text-title-lg text-deep-purple">No terms match “{query}”</p>
              <p className="mt-2 text-[15px] text-muted">
                {tab !== "All" ? `Nothing in ${tab} — try searching all topics.` : "Try a different spelling or abbreviation."}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                {tab !== "All" && (
                  <button
                    type="button"
                    onClick={() => setTab("All")}
                    className="rounded-full border border-line-strong px-4 py-2 text-[14px] font-medium text-deep-purple hover:bg-lavender"
                  >
                    Search all topics
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded-full border border-line-strong px-4 py-2 text-[14px] font-medium text-deep-purple hover:bg-lavender"
                >
                  Clear search
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
