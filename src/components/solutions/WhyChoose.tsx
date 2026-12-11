/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import type { whyChoose as WhyChooseData } from "@/data/solutions/d2c";
import { Highlight } from "./Highlight";
import { InView } from "./InView";

/**
 * 06 — Why D2C brands choose Hexalog.
 * Designer notes: "Clouds to float … left to right" → the cloud band drifts;
 * "Hexu to appear from clouds" → the Hexanaut rises out of the cloud bank when scrolled into view.
 */
export function WhyChoose({ data }: { data: typeof WhyChooseData }) {
  return (
    <section aria-labelledby="why-heading" className="relative overflow-hidden bg-lavender pt-14">
      <div className="relative mx-auto max-w-[1240px] px-5 text-center">
        <h2 id="why-heading" className="font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">
          {data.heading}
          <Highlight>{data.highlight}</Highlight>
        </h2>
        <p className="mx-auto mt-[22px] max-w-[560px] text-[15.84px] leading-[23.76px] text-deep-purple">{data.intro}</p>
      </div>

      <ul className="relative z-10 mx-auto mt-12 grid max-w-[1240px] grid-cols-1 gap-6 px-5 md:grid-cols-2 lg:mt-[72px]">
        {data.cards.map((card) => (
          <li
            key={card.title}
            className="flex min-h-[170px] flex-col gap-3 rounded-[10px] bg-white p-6 shadow-[0_0_0_rgb(38_18_77/0)] transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_22px_44px_-16px_rgb(38_18_77/0.28)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <img src={card.icon} alt="" aria-hidden width={20} height={20} className="size-5" />
            <h3 className="font-display text-[20px] leading-[1.3] font-bold tracking-[-0.02em] text-deep-purple">{card.title}</h3>
            <p className="text-[16px] leading-6 text-deep-purple">{card.body}</p>
          </li>
        ))}
      </ul>

      {/* Cloud band drifting behind the cards (Figma "Clouds under mission and vision"). Spans wide screens and
          fades out on all four sides, so it never shows a hard rectangular edge. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[209px] left-1/2 h-[578px] w-[min(100vw,1920px)] min-w-[1451px] -translate-x-1/2 overflow-hidden [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,transparent,#000_24%,#000_76%,transparent),linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]"
      >
        <div className="absolute inset-0 animate-[cloud-drift_16s_ease-in-out_infinite] motion-reduce:animate-none">
          <Image
            src="/solutions/d2c/clouds-hero.png"
            alt=""
            width={3000}
            height={1688}
            sizes="(min-width: 1452px) 100vw, 1451px"
            className="absolute top-[-41.21%] left-0 h-[141.25%] w-full max-w-none object-cover"
          />
        </div>
      </div>

      {/* Hexu rising out of the clouds. Coordinates are the Figma 1440-wide frame, centred. */}
      <InView className="relative h-[300px] overflow-hidden sm:h-[415px]" threshold={0.25}>
        <div aria-hidden className="pointer-events-none absolute top-[-88px] left-1/2 h-[503px] w-[1440px] -translate-x-1/2 max-sm:top-[-150px]">
          <div className="absolute inset-0 translate-y-[300px] opacity-0 transition-[translate,opacity] duration-[1400ms] ease-[cubic-bezier(.2,.8,.2,1)] group-data-[inview=true]:translate-y-0 group-data-[inview=true]:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
            <div className="absolute inset-0 group-data-[inview=true]:animate-[hexu-float_5s_ease-in-out_1.4s_infinite] motion-reduce:animate-none">
              <img
                src="/solutions/why/trail.svg"
                alt=""
                className="absolute top-[345.3px] left-[462.2px] h-[273.9px] w-[347.4px] max-w-none -rotate-[26.98deg]"
              />
              <div className="absolute top-[83.5px] left-[618.3px] h-[294px] w-[196px] -rotate-[3.71deg]">
                <Image src="/solutions/why/hexu-box.png" alt="" fill sizes="196px" className="object-cover" />
              </div>
            </div>
          </div>

          <div className="absolute inset-0 animate-[cloud-drift_12s_ease-in-out_infinite] motion-reduce:animate-none">
            <img src="/solutions/why/cloud-main.svg" alt="" className="absolute top-[386.45px] left-[559px] h-[191.46px] w-[299px] max-w-none" />
            <img src="/solutions/why/cloud-right.svg" alt="" className="absolute top-[444.51px] left-[843px] h-[106.22px] w-[162.28px] max-w-none" />
            <img
              src="/solutions/why/cloud-left.svg"
              alt=""
              className="absolute top-[444.45px] left-[412px] h-[106.22px] w-[162.28px] max-w-none -scale-x-100"
            />
          </div>
        </div>
      </InView>
    </section>
  );
}
