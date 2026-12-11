import type { WayStep } from "./types";

/**
 * Static "08 — The Hexalog Way" section from Figma. Server-renderable; used
 * as the SSR / no-JS / reduced-motion / no-WebGL fallback for HexalogWayFlight.
 */
export function HexalogWayStatic({ steps, headingId }: { steps: WayStep[]; headingId: string }) {
  return (
    <section aria-labelledby={headingId} className="bg-lavender px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1200px]">
        <h2
          id={headingId}
          className="text-center font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]"
        >
          The <span className="bg-accent-yellow px-[6px]">Hexalog Way</span>
        </h2>

        <ol className="mt-10 border-t border-line sm:mt-12">
          {steps.map((step) => (
            <li
              key={step.num}
              className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-line py-6 md:grid-cols-[72px_320px_minmax(0,1fr)] md:gap-12 md:py-8"
            >
              <span className="h-fit w-fit rounded-full bg-lavender px-2.5 py-1 font-sans text-[12px] leading-[1.2] font-bold tracking-[0.06em] text-purple-cta uppercase md:mt-1">
                {step.num}
              </span>
              <div>
                <h3 className="font-display text-[20px] leading-[1.3] font-bold tracking-[-0.02em] text-deep-purple">
                  {step.title}
                </h3>
                <p className="mt-1 font-sans text-[14px] leading-[1.5] text-muted">{step.duration}</p>
              </div>
              <p className="col-span-2 font-sans text-[16px] leading-6 text-deep-purple md:col-span-1">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
