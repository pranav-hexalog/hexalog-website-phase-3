/* eslint-disable @next/next/no-img-element */
import type { Metric } from "@/data/solutions/d2c";

/** 03 — Scale & service metrics: four figures, each with a thin bracket line on the left. */
export function MetricsBar({ metrics }: { metrics: Metric[] }) {
  return (
    <section aria-label="Hexalog in numbers" className="bg-lavender px-5 py-16 lg:pt-[88px] lg:pb-[78px]">
      <ul className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-6 gap-y-12 text-purple-cta lg:grid-cols-4 lg:gap-x-[75px]">
        {metrics.map((m) => (
          <li key={m.label} className="relative flex min-h-[179px] flex-col pt-[26px] pl-[27px]">
            <img src={m.line} alt="" aria-hidden width={16} height={179} className="absolute top-0 left-0 h-[179px] w-4" />
            <p className={`flex font-display font-bold ${m.unitPos === "sup" ? "items-start" : "items-baseline"}`}>
              <span className="text-[44px] leading-[1.1] tracking-[-0.04em] sm:text-[58px]">{m.value}</span>
              <span
                className={`ml-2 leading-[1.2] ${
                  m.unitSize === "lg" ? "text-[30px] tracking-[-0.04em] sm:text-[36px]" : "text-[22px] tracking-[-0.02em] sm:text-[28px]"
                } ${m.unitPos === "sup" ? "mt-1" : ""}`}
              >
                {m.unit}
              </span>
            </p>
            <p className="mt-auto pt-5 text-[16px] leading-6 font-bold tracking-[0.01em]">{m.label}</p>
            <p className="text-[14px] leading-6 tracking-[0.01em]">{m.caption}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
