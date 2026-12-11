import Image from "next/image";
import Link from "next/link";
import { GhostButton } from "@/components/ui/GhostButton";
import { NotchedButton } from "@/components/ui/NotchedButton";
import { Highlight } from "@/components/solutions/Highlight";
import type { HubHero as HeroData } from "@/data/services";

/** Hub hero (All services / All solutions): clouds, breadcrumb, title with highlighted tail, intro, two CTAs. */
export function HubHero({ hero }: { hero: HeroData }) {
  return (
    <section className="relative overflow-hidden bg-lavender pt-14 pb-20 sm:pt-20 lg:pt-[104px] lg:pb-[143px]">
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-[480px] w-[960px] -translate-x-1/2 overflow-hidden sm:h-[720px] sm:w-[1440px] min-[1441px]:[mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]"
      >
        <Image src="/solutions/d2c/clouds-hero.png" alt="" width={3000} height={1688} preload sizes="1440px" className="absolute top-[-13.4%] left-0 h-[113.39%] w-[100.76%] max-w-none" />
      </div>
      <div className="relative mx-auto flex max-w-[860px] flex-col items-center px-5 text-center">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-[13px] leading-[15.6px] font-medium">
            {hero.crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden className="text-deep-purple/35">/</span>}
                {i < hero.crumbs.length - 1 && c.href ? (
                  <Link href={c.href} className="text-muted transition-colors hover:text-deep-purple">{c.label}</Link>
                ) : (
                  <span aria-current="page" className="text-deep-purple">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="text-display mt-6 max-w-[757px] text-deep-purple">
          {hero.titleLead}{" "}
          <span className="whitespace-nowrap">
            {hero.titleTail}
            <Highlight>{hero.highlight}</Highlight>
          </span>
        </h1>
        <p className="mt-6 max-w-[661px] text-[15.84px] leading-[23.76px] text-deep-purple">
          {hero.intro[0]} <br className="max-sm:hidden" />
          {hero.intro[1]}
        </p>
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <NotchedButton href={hero.primary.href}>{hero.primary.label}</NotchedButton>
          <GhostButton href={hero.secondary.href} className="w-[182px] bg-white">{hero.secondary.label}</GhostButton>
        </div>
      </div>
    </section>
  );
}
