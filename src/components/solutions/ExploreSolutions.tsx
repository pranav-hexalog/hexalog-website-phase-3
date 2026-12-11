import Link from "next/link";
import type { SolutionContent } from "@/data/solutions/types";
import { Highlight } from "./Highlight";

/** "Explore other solutions" — two cards linking to the sibling Solutions pages. */
export function ExploreSolutions({ data }: { data: NonNullable<SolutionContent["explore"]> }) {
  return (
    <section aria-labelledby="explore-heading" className="bg-white px-5 py-16 lg:py-24">
      <div className="mx-auto max-w-[1200px]">
        <h2 id="explore-heading" className="text-center font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">
          {data.heading[0]} <Highlight>{data.heading[1]}</Highlight>
        </h2>
        <ul className="mt-12 grid gap-6 md:grid-cols-2">
          {data.cards.map((c) => (
            <li key={c.href}>
              <Link
                href={c.href}
                className="group flex h-full min-h-[200px] flex-col justify-between gap-10 rounded-2xl bg-lavender p-8 transition-[translate,box-shadow] duration-300 hover:-translate-y-2 hover:shadow-[0_22px_44px_-16px_rgb(38_18_77/0.28)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-bright motion-reduce:hover:translate-y-0"
              >
                <span className="font-display text-[28px] leading-[1.2] font-bold tracking-[-0.02em] text-deep-purple">{c.title}</span>
                <span className="flex items-center justify-between text-[16px] text-deep-purple">
                  {c.body}
                  <span aria-hidden className="text-[22px] text-purple-cta transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
