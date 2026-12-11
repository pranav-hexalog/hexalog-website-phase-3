/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import type { BrandLogo } from "@/data/solutions/d2c";

/**
 * 02 — Brand logo rail: logos on purple container-door tiles, scrolling as a marquee.
 * The list is rendered twice so the -50% loop is seamless; the second copy is aria-hidden.
 */
export function LogoRail({ title, logos }: { title: string; logos: BrandLogo[] }) {
  return (
    <section aria-labelledby="logo-rail-title" className="relative overflow-hidden bg-lavender pt-6 pb-4">
      <h2 id="logo-rail-title" className="text-center font-display text-[16px] leading-[1.3] font-bold tracking-[-0.02em] text-purple-cta">
        {title}
      </h2>

      <div className="group mt-9 pt-14">
        <div className="flex w-max animate-[marquee_48s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 gap-4 pr-4">
              {logos.map((logo, i) => (
                <li key={logo.name} className="relative h-[68px] w-[279px] shrink-0">
                  <Image src="/solutions/logos/tile-bg.png" alt="" fill sizes="279px" className="object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    {logo.crop ? (
                      <span className="relative overflow-hidden" style={{ width: logo.width, height: logo.height }}>
                        <img src={logo.src} alt={copy === 0 ? logo.name : ""} className="absolute max-w-none" style={logo.crop} />
                      </span>
                    ) : (
                      <img
                        src={logo.src}
                        alt={copy === 0 ? logo.name : ""}
                        width={logo.width}
                        height={logo.height}
                        className="max-w-none object-contain"
                        style={{ width: logo.width, height: logo.height }}
                      />
                    )}
                  </span>
                  {/* Waving Hexanaut sitting on the second tile. */}
                  {i === 1 && (
                    <span aria-hidden className="absolute top-[-56px] left-[200px] h-[90px] w-[67px]">
                      <Image src="/solutions/logos/mascot-wave.png" alt="" fill sizes="67px" className="object-cover" />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
