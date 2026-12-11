"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { SearchField } from "@/components/ui/SearchField";
import type { Guide, Insight } from "@/data/blog";
import { CardRail } from "./CardRail";
import { HandbookCover } from "./HandbookCover";

type Props = {
  topics: string[];
  insights: { heading: string; intro: string; items: Insight[] };
  handbook: { heading: string; intro: string; items: Guide[] };
  popularTopics: string[];
};

const matches = (q: string, ...fields: string[]) => fields.some((f) => f.toLowerCase().includes(q));

/**
 * Search + topic tabs filter both rails (Industry Insights, Handbook & Guides).
 * "Popular topics" chips fill the search and scroll back up to it.
 */
export function BlogExplorer({ topics, insights, handbook, popularTopics }: Props) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All");
  const searchRef = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();

  const ins = useMemo(
    () => insights.items.filter((i) => (topic === "All" || i.topic === topic) && (!q || matches(q, i.title, i.tag, i.topic))),
    [insights.items, topic, q],
  );
  const guides = useMemo(
    () => handbook.items.filter((g) => (topic === "All" || g.topic === topic) && (!q || matches(q, g.title, g.kind, g.topic))),
    [handbook.items, topic, q],
  );

  const card = "group flex h-full flex-col overflow-hidden rounded-2xl bg-white transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgb(38_18_77/0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright motion-reduce:hover:translate-y-0";

  return (
    <>
      <section aria-label="Search and Industry Insights" className="bg-lavender pt-16 pb-16 lg:pt-20 lg:pb-24">
        <div ref={searchRef} className="mx-auto max-w-[1200px] scroll-mt-28 px-5 min-[1240px]:px-0">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search articles, guides, HS codes…"
            label="Search the blog"
            resultSummary={`${ins.length + guides.length} results`}
          />
          <div role="tablist" aria-label="Topics" className="scrollbar-none mt-8 flex items-end gap-1 overflow-x-auto border-b border-[#dbd3e9]">
            {topics.map((t) => {
              const active = t === topic;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTopic(t)}
                  className={`-mb-px shrink-0 rounded-t-[10px] border border-b-0 px-3.5 py-2.5 text-[14px] leading-[1.2] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-purple-bright ${
                    active ? "border-purple-cta/20 bg-white text-deep-purple" : "border-transparent text-muted hover:text-deep-purple"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-16 lg:mt-[72px]">
          <CardRail id="insights-heading" heading={insights.heading} intro={insights.intro} progress empty={ins.length === 0}>
            {ins.map((i) => (
              <li key={i.title} className="w-[min(384px,82vw)] shrink-0 snap-start">
                <Link href={i.href} className={`${card} border-[0.5px] border-black/10`}>
                  <span className="relative block h-[216px] overflow-hidden">
                    <Image src={i.image} alt="" fill sizes="384px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  </span>
                  <span className="flex flex-col items-start gap-3 p-6">
                    <span className={`rounded-full px-2.5 py-1 text-[12px] leading-[1.2] font-medium text-purple-cta border-[0.5px] border-black/10 bg-[#f5f5ff]`}>{i.tag}</span>
                    <span className="text-[20px] leading-[1.5] font-semibold text-deep-purple">{i.title}</span>
                    <span className="text-[12px] leading-[1.5] text-muted">{i.meta}</span>
                  </span>
                </Link>
              </li>
            ))}
          </CardRail>
        </div>
      </section>

      <section aria-label={handbook.heading} className="bg-white py-16 lg:pt-24 lg:pb-[147px]">
        <CardRail id="handbook-heading" heading={handbook.heading} intro={handbook.intro} empty={guides.length === 0}>
          {guides.map((g) => (
            <li key={g.title} className="w-[min(282px,72vw)] shrink-0 snap-start">
              <Link href={g.href} className={`${card} border-[0.5px] border-black/10`}>
                <HandbookCover kind={g.kind} title={g.coverTitle} />
                <span className="flex flex-col items-start gap-2.5 px-5 pt-5 pb-6">
                  <span className="rounded-full bg-lavender px-2.5 py-1 text-[12px] leading-[1.2] font-medium text-purple-cta">{g.kind}</span>
                  <span className="text-[20px] leading-[1.5] font-semibold text-deep-purple">{g.title}</span>
                  <span className="text-[12px] leading-[1.5] text-muted">{g.meta}</span>
                </span>
              </Link>
            </li>
          ))}
        </CardRail>
      </section>

      <section aria-labelledby="popular-heading" className="bg-lavender px-5 py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px]">
          <h2 id="popular-heading" className="font-display text-[28px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[32px]">Popular topics</h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {popularTopics.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => {
                    setTopic("All");
                    setQuery(t);
                    searchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="h-[38px] rounded-full bg-white px-[18.5px] text-[14px] leading-[1.2] font-medium text-deep-purple transition-colors hover:bg-purple-cta hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright"
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
