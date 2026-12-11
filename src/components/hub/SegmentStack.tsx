import Image from "next/image";
import { Highlight } from "@/components/solutions/Highlight";
import { NotchedButton } from "@/components/ui/NotchedButton";
import type { Segment, StackHeading } from "@/data/services";

/**
 * "Built for how you ship": dark purple panel with three sticky cards. Each card rotates in from
 * its bottom-centre as it enters (CSS scroll-driven, see `.stack-card` in globals.css) and later
 * cards cover earlier ones. Spacer <li>s (never margins) separate the sticky children.
 */
export function SegmentStack({ stack, segments, id = "stack-heading" }: { stack: StackHeading; segments: Segment[]; id?: string }) {
  return (
    <section
      aria-labelledby={id}
      className="relative overflow-clip rounded-t-[32px] bg-[linear-gradient(135.8deg,#582ab3_3.8%,#26124d_60.7%)] px-5 pt-16 pb-20 lg:rounded-t-[60px] lg:pt-24 lg:pb-32"
    >
      <div className="relative mx-auto max-w-[1200px]">
        <h2 id={id} className="text-center font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-white sm:text-[40px]">
          {stack.heading[0]}
          <Highlight className="px-1.5">{stack.heading[1]}</Highlight>
        </h2>
        {stack.subtitle && <p className="mx-auto mt-3 max-w-[620px] text-center text-[18px] leading-[27px] text-white/85">{stack.subtitle}</p>}

        {/* Watermark sits under the heading; the first card overlaps only its lower edge. */}
        <p aria-hidden className="pointer-events-none relative left-1/2 mt-4 w-max -translate-x-1/2 font-display text-[clamp(64px,13.9vw,200px)] leading-none font-bold tracking-[-0.04em] whitespace-nowrap text-white/[0.07] select-none">
          HOW YOU SHIP
        </p>
        <ul className="relative -mt-[clamp(24px,5.2vw,75px)]">
          {segments.map((s, i) => {
            const imageLeft = s.imageSide === "left";
            return (
              <li key={s.key} className="contents">
                <div className="stack-card sticky top-20 flex flex-col rounded-3xl lg:h-[460px] lg:flex-row">
                  {/* Text panel */}
                  <div className={`flex flex-col items-start justify-center gap-5 bg-lavender px-6 py-10 max-lg:rounded-t-3xl sm:px-12 lg:w-1/2 lg:px-[72px] lg:py-16 ${imageLeft ? "lg:order-2 lg:rounded-r-3xl" : "lg:rounded-l-3xl"}`}>
                    <p className="text-eyebrow text-purple-cta">{`0${i + 1} / 0${segments.length}`}</p>
                    <h3 className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] whitespace-nowrap text-deep-purple sm:text-[40px]">{s.title}</h3>
                    <p className="max-w-[440px] text-[16px] leading-6 text-ink">{s.body}</p>
                    <ul className="flex flex-wrap gap-2">
                      {s.tags.map((t) => (
                        <li key={t} className="rounded-full border border-purple-cta/30 bg-white px-4 py-2 text-[14px] leading-[1.2] font-medium text-purple-cta">{t}</li>
                      ))}
                    </ul>
                    <div aria-hidden className="h-1" />
                    <NotchedButton href={s.href}>Explore more</NotchedButton>
                  </div>

                  {/* Image panel: the photo may rise above the card edge (like the Figma cut-outs) */}
                  <div className={`relative min-h-[300px] bg-purple-cta max-lg:rounded-b-3xl lg:w-1/2 ${imageLeft ? "lg:order-1 lg:rounded-l-3xl" : "lg:rounded-r-3xl"}`}>
                    <div aria-hidden className={`absolute inset-0 overflow-hidden ${imageLeft ? "lg:rounded-l-3xl" : "lg:rounded-r-3xl"} max-lg:rounded-b-3xl`}>
                      <span className={`absolute top-[14%] font-display leading-[1.1] font-bold whitespace-nowrap text-white/5 select-none ${s.key === "d2c" ? "left-[-3%] text-[clamp(120px,22vw,324px)] tracking-[-0.04em]" : s.key === "msme" ? "left-[-3%] text-[clamp(100px,16vw,230px)] tracking-[-0.04em]" : "left-[-2%] top-[33%] text-[clamp(56px,7.7vw,111px)] tracking-[-0.04em]"}`}>
                        {s.ghost}
                      </span>
                    </div>
                    <Image
                      src={s.image}
                      alt=""
                      width={1400}
                      height={1100}
                      sizes="(min-width: 1024px) 640px, 90vw"
                      className={`absolute bottom-0 w-auto max-w-none object-contain object-bottom ${
                        s.key === "msme"
                          ? "left-0 h-[105%] lg:rounded-bl-[20px]"
                          : s.key === "enterprise"
                            ? "right-0 h-[107%]"
                            : "left-0 h-[114%]"
                      } max-lg:left-1/2 max-lg:h-[110%] max-lg:-translate-x-1/2`}
                    />
                  </div>
                </div>
                {i < segments.length - 1 && <div aria-hidden className="h-5 lg:h-12" />}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
