import Image from "next/image";
import Link from "next/link";

type Illustration = {
  src: string;
  /** Intrinsic pixel size of the source image. */
  intrinsic: { width: number; height: number };
  /** Frame position/size inside the 1200px content column (Figma values). */
  frame: { left: number; top: number; width: number; height: number };
  /** Crop of the source image inside the frame, as % of the frame (Figma values). */
  crop: { left: string; top: string; width: string; height: string };
  /** Optional tilt in degrees (Figma rotation, e.g. the Blog browser card). */
  rotate?: number;
  /** Yellow radial glow behind the illustration (432px circle). */
  glow: { left: number; top: number };
};

type Props = {
  breadcrumb: string;
  title: string;
  intro: string;
  illustration: Illustration;
};

/**
 * White hero used by Resources pages. Desktop positions mirror the 1440px Figma
 * frame (header is 96px tall, so Figma y − 96 = y inside this section).
 */
export function PageHero({ breadcrumb, title, intro, illustration }: Props) {
  const { frame, crop, glow } = illustration;
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="relative mx-auto w-full max-w-[1240px] px-5 pt-12 pb-0 sm:pt-20 xl:h-[576px] xl:pt-[188px]">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-[13px] leading-[15.6px] font-medium">
            <li className="flex items-center gap-2">
              <Link href="#" className="text-muted transition-colors hover:text-deep-purple">
                Resources
              </Link>
              <span aria-hidden className="text-deep-purple/35">
                /
              </span>
            </li>
            <li aria-current="page" className="text-deep-purple">
              {breadcrumb}
            </li>
          </ol>
        </nav>

        <h1 className="text-display mt-6 max-w-[560px] text-deep-purple">{title}</h1>
        <p className="mt-6 max-w-[540px] text-[15.84px] xl:mt-[46px] leading-[23.76px] text-deep-purple">{intro}</p>

        {/* Illustration — stacked under the copy on small screens, absolutely placed on desktop. */}
        <div className="relative mx-auto mt-6 w-full max-w-[511px] xl:absolute xl:mt-0 xl:max-w-none xl:[left:var(--x)] xl:[top:var(--y)] xl:h-[var(--h)] xl:w-[var(--w)]"
          style={
            {
              "--x": `${frame.left + 20}px`,
              "--y": `${frame.top}px`,
              "--w": `${frame.width}px`,
              "--h": `${frame.height}px`,
              aspectRatio: `${frame.width} / ${frame.height}`,
            } as React.CSSProperties
          }
        >
          <div
            aria-hidden
            className="pointer-events-none absolute size-[832px] max-w-none"
            style={{ left: glow.left - frame.left - 200, top: glow.top - frame.top - 200 }}
          >
            <Image src="/images/illustrations/hero-glow.png" alt="" fill sizes="832px" className="object-contain" />
          </div>
          <div className="absolute inset-0 overflow-hidden">
            <Image
              src={illustration.src}
              alt=""
              width={illustration.intrinsic.width}
              height={illustration.intrinsic.height}
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1280px) 1250px, 120vw"
              className="absolute max-w-none"
              style={{ left: crop.left, top: crop.top, width: crop.width, height: crop.height, rotate: illustration.rotate ? `${illustration.rotate}deg` : undefined }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
