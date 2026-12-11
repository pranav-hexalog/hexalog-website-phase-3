import Image from "next/image";
import Link from "next/link";
import { NotchedButton } from "@/components/ui/NotchedButton";
import type { hero as HeroData } from "@/data/solutions/d2c";
import { Highlight } from "./Highlight";

/** 01 — Hero: clouds, breadcrumb, two-line display title, intro, CTA, 3-photo mosaic. */
export function SolutionHero({ hero }: { hero: typeof HeroData }) {
  const { images } = hero;
  return (
    <section className="relative overflow-hidden bg-lavender pb-16 lg:pb-20">
      {/*
        Clouds (hero) — kept at the Figma size (1440 × 720 band) so they look the same on wide
        screens; the band's left/right edges fade out instead of ending in a hard line.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-[480px] w-[960px] -translate-x-1/2 overflow-hidden sm:h-[720px] sm:w-[1440px] min-[1441px]:[mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]"
      >
        <Image
          src="/solutions/d2c/clouds-hero.png"
          alt=""
          width={3000}
          height={1688}
          preload
          sizes="1440px"
          className="absolute top-[-13.4%] left-0 h-[113.39%] w-[100.76%] max-w-none"
        />
      </div>

      <div className="relative mx-auto flex max-w-[860px] flex-col items-center px-5 pt-14 text-center sm:pt-20 lg:pt-[104px]">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-[13px] leading-[15.6px] font-medium">
            <li>
              <Link href="/" className="text-muted transition-colors hover:text-deep-purple">
                Home
              </Link>
            </li>
            <li aria-hidden className="text-deep-purple/35">/</li>
            <li>
              <Link href="/all-solutions" className="text-muted transition-colors hover:text-deep-purple">
                Solutions
              </Link>
            </li>
            <li aria-hidden className="text-deep-purple/35">/</li>
            <li aria-current="page" className="text-deep-purple">
              {hero.breadcrumb}
            </li>
          </ol>
        </nav>

        <h1 className="text-display mt-6 flex flex-col items-center text-deep-purple">
          <span>{hero.titleLines[0]}</span>
          <span>
            {hero.titleLines[1]} <Highlight>{hero.highlight}</Highlight>
          </span>
        </h1>

        <p className="mt-6 max-w-[664px] text-[15.84px] leading-[23.76px] text-deep-purple">{hero.intro}</p>

        <NotchedButton href={hero.cta.href} className="mt-12">
          {hero.cta.label}
        </NotchedButton>
      </div>

      {/* Container95 — 1200 × 556 photo mosaic (two stacked left, one tall right). */}
      <div className="relative mx-auto mt-16 grid max-w-[1240px] grid-cols-2 gap-3 px-5 lg:mt-[85px]">
        <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 sm:grid-cols-1">
          <div className="relative aspect-[594/272] overflow-hidden rounded-[10px] bg-[#f5f5ff]">
            <Image src={images.packing.src} alt={images.packing.alt} fill sizes="(min-width: 640px) 594px, 50vw" className="object-cover" />
          </div>
          <div className="relative aspect-[594/272] overflow-hidden rounded-[10px] bg-[#f5f5ff]">
            <Image src={images.labelling.src} alt={images.labelling.alt} fill sizes="(min-width: 640px) 594px, 50vw" className="object-cover" />
          </div>
        </div>
        <div className="relative col-span-2 aspect-[594/556] overflow-hidden rounded-[10px] bg-[#f5f5ff] sm:col-span-1 sm:aspect-auto">
          <Image src={images.rider.src} alt={images.rider.alt} fill sizes="(min-width: 640px) 594px, 100vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}
