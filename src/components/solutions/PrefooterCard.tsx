import { GhostButton } from "@/components/ui/GhostButton";
import { NotchedButton } from "@/components/ui/NotchedButton";
import { InView } from "./InView";

type Props = {
  titleLines: [string, string];
  subtitle: [string, string];
  primary: { label: string; href: string };
  secondary: { label: string; href: string; icon?: string };
};

/**
 * Pre-footer card as on hexalog.in: full-bleed illustrated panorama (no purple wash), 32px corners,
 * and a heading that resolves word by word out of a blur when it scrolls into view.
 */
export function PrefooterCard({ titleLines, subtitle, primary, secondary }: Props) {
  let w = 0; // running word index for the stagger
  return (
    <div className="bg-white px-[clamp(20px,5vw,72px)] pt-[min(6.9vw,100px)] pb-[min(5.5vw,80px)] max-[1030px]:px-4 max-[1030px]:pt-16 max-[1030px]:pb-12">
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-col items-center justify-center gap-12 overflow-hidden rounded-[32px] px-[clamp(24px,4vw,64px)] py-[min(6.9vw,100px)] max-[1030px]:gap-6 max-[1030px]:rounded-[24px] max-[1030px]:px-5 max-[1030px]:py-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/solutions/d2c/prefooter-pano.webp"
          alt=""
          aria-hidden
          width={1322}
          height={465}
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />

        <InView className="relative flex w-[1000px] max-w-full flex-col items-center gap-6 text-center text-white" threshold={0.4}>
          <h2 className="w-[780px] max-w-full font-display lg:w-auto lg:whitespace-nowrap text-[52px] leading-[1.1] font-bold tracking-[-2.08px] text-balance max-[1030px]:text-[32px] max-[1030px]:tracking-[-1.28px]">
            {titleLines.map((line) => (
              <span key={line} className="block text-balance">
                {line.split(" ").map((word, i, arr) => {
                  const delay = w++ * 60;
                  return (
                    <span key={i}>
                      <span
                        className="inline-block translate-y-3 opacity-0 blur-[10px] transition-[opacity,filter,translate] duration-700 ease-out group-data-[inview=true]:translate-y-0 group-data-[inview=true]:opacity-100 group-data-[inview=true]:blur-none motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:blur-none motion-reduce:transition-none"
                        style={{ transitionDelay: `${delay}ms` }}
                      >
                        {word}
                      </span>
                      {i < arr.length - 1 ? " " : null}
                    </span>
                  );
                })}
              </span>
            ))}
          </h2>
          <p className="w-[780px] max-w-full text-[16px] leading-[1.5] max-[1030px]:text-[15px]">
            <span className="block">{subtitle[0]}</span>
            <span className="block">{subtitle[1]}</span>
          </p>
        </InView>

        <div className="relative flex items-center gap-4 max-[1030px]:flex-wrap max-[1030px]:justify-center">
          <NotchedButton href={primary.href}>{primary.label}</NotchedButton>
          <GhostButton href={secondary.href} icon={secondary.icon}>
            {secondary.label}
          </GhostButton>
        </div>
      </div>
    </div>
  );
}
