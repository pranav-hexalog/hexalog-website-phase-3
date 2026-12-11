import Image from "next/image";
import { GhostButton } from "./GhostButton";
import { NotchedButton } from "./NotchedButton";

type Props = {
  titleLines: [string, string];
  subtitle: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string; icon?: string };
  /** Hexanaut peeking over the top-right corner; omit for the plain Solutions variant. */
  mascot?: string;
  /** Height of the purple wash over the illustration (Figma: 453 on FAQ, 293 on Glossary). */
  washHeight?: number;
  /** Mascot offset from the banner's right edge on desktop (Figma: 32.5 FAQ, 37.5 Glossary). */
  mascotRight?: number;
};

/** "CTA Preliminary Footer" — 1287px illustrated banner with the Hexanaut mascot. */
export function CtaBanner({
  titleLines,
  subtitle,
  primary,
  secondary = { label: "See how it works", href: "#" },
  mascot,
  washHeight = 453,
  mascotRight = 32.5,
}: Props) {
  return (
    <div className="mx-auto w-full max-w-[1327px] px-5">
      <div className="relative isolate min-h-[420px] rounded-xl border-[0.5px] border-[rgb(13_13_13/0.1)] sm:min-h-[453px]">
        {/* Illustration + blurred purple wash, clipped to the banner (Figma: overflow clip). */}
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden rounded-xl">
          <Image
            src="/images/illustrations/cta-bg.png"
            alt=""
            fill
            sizes="(min-width: 1327px) 1287px, 100vw"
            className="object-cover object-bottom"
          />
          <div
            className="absolute top-[-24.5px] left-[-22.4%] w-[133.7%] bg-gradient-to-b from-[rgb(61_25_132/0.68)] to-[rgb(79_38_153/0.17)] blur-[50px]"
            style={{ height: washHeight }}
          />
        </div>

        <div className="mx-auto flex max-w-[833px] flex-col items-center gap-10 px-6 pt-[72px] pb-16 text-center text-white sm:gap-12 sm:pt-[85.5px]">
          <div className="flex flex-col items-center gap-6 sm:gap-8">
            <h2 className="flex max-w-[585px] flex-col gap-1.5 lg:max-w-none lg:whitespace-nowrap font-display text-[34px] leading-[1.1] font-bold tracking-[-0.04em] sm:text-[44px] lg:text-[52px] lg:leading-[57.2px]">
              <span>{titleLines[0]}</span>
              <span className="mix-blend-hard-light">{titleLines[1]}</span>
            </h2>
            <p className="text-[16px] leading-6 whitespace-pre-line">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <NotchedButton href={primary.href}>{primary.label}</NotchedButton>
            <GhostButton href={secondary.href} icon={secondary.icon}>
              {secondary.label}
            </GhostButton>
          </div>
        </div>

        {mascot && (
        <div
          aria-hidden
          className="pointer-events-none absolute -top-[110px] right-0 size-[180px] sm:-top-[150px] sm:right-4 sm:size-[240px] lg:-top-[182.5px] lg:[right:var(--mascot-right)] lg:size-[297px]"
          style={{ "--mascot-right": `${mascotRight}px` } as React.CSSProperties}
        >
          <Image src={mascot} alt="" fill sizes="297px" className="object-cover" />
        </div>
        )}
      </div>
    </div>
  );
}
