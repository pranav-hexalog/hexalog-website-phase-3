import Image from "next/image";
import Link from "next/link";
import { Highlight } from "@/components/solutions/Highlight";
import type { GridIntro, ServiceCard } from "@/data/services";

/** "Our end-to-end solutions": heading + intro row, then the six service cards (3 × 2). */
export function ServiceGrid({ intro, services, standalone = false }: { intro: GridIntro; services: ServiceCard[]; standalone?: boolean }) {
  return (
    <section aria-labelledby="services-heading" className={`bg-lavender px-5 ${standalone ? "pt-16 lg:pt-[120px]" : "pb-20 lg:pb-[144px]"}`}>
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-[181px]">
          <h2 id="services-heading" className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px] lg:shrink-0"
            style={{ maxWidth: intro.headingWidth }}>
            {intro.heading[0]}
            <Highlight className="px-0">{intro.heading[1]}</Highlight>
            {intro.heading[2]}
          </h2>
          <div className="flex max-w-[453px] flex-col gap-4">
            <p className="text-[16px] leading-6 text-deep-purple">{intro.body}</p>
            {intro.icons && (
            <ul aria-hidden className="flex gap-6">
              {intro.icons.map((src) => (
                <li key={src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="size-[26px]" />
                </li>
              ))}
            </ul>
            )}
          </div>
        </div>

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:mt-[60px] lg:grid-cols-3">
          {services.map((s) => (
            <li key={s.title}>
              <Link
                href={s.href}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgb(38_18_77/0.25)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-bright motion-reduce:hover:translate-y-0"
              >
                <span className="relative block aspect-[382/216] overflow-hidden">
                  <Image src={s.image} alt="" fill sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                </span>
                <span className="flex min-h-[215px] flex-1 flex-col gap-3 p-6">
                  <span className="text-[20px] leading-[1.5] font-semibold text-deep-purple">{s.title}</span>
                  <span className="text-[16px] leading-[1.5] text-ink">{s.body}</span>
                  <span className="mt-auto pt-3 text-[14px] leading-[1.2] font-medium text-purple-cta underline">Explore →</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
