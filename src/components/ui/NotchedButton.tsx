import Link from "next/link";

type Variant = "nav" | "cta" | "yellow";

const variants: Record<
  Variant,
  {
    width: number;
    bg: string;
    bgWidth: number;
    text: string;
    padding: string;
    divider: number;
    dividerColor: string;
    arrowBox: number;
    arrow: string;
    arrowSize: number;
  }
> = {
  // Header "Get a quote" — 145 × 37, Geist Medium 13.
  nav: {
    width: 145,
    bg: "/images/icons/quote-button-bg.svg",
    bgWidth: 159,
    text: "text-[13px] leading-[15.6px]",
    padding: "pl-[15.5px] pr-[13px]",
    divider: 104,
    dividerColor: "bg-lavender",
    arrowBox: 14,
    arrow: "/images/icons/quote-arrow.svg",
    arrowSize: 8.14,
  },
  // CTA banner primary — 157 × 37, Geist Medium 14.
  cta: {
    width: 157,
    bg: "/images/icons/cta-button-bg.svg",
    bgWidth: 171,
    text: "text-[14px] leading-[16.8px]",
    padding: "pl-[16.8px] pr-[15px]",
    divider: 116,
    dividerColor: "bg-lavender",
    arrowBox: 16,
    arrow: "/images/icons/cta-arrow.svg",
    arrowSize: 9.07,
  },
  // Yellow on dark sections (Solutions FAQ) — same 157 × 37 shape, purple text + arrow.
  yellow: {
    width: 157,
    bg: "/images/icons/cta-button-bg-yellow.svg",
    bgWidth: 171,
    text: "text-[14px] leading-[16.8px] text-purple-cta",
    padding: "pl-[16.8px] pr-[15px]",
    divider: 116,
    dividerColor: "bg-purple-cta",
    arrowBox: 16,
    arrow: "/images/icons/cta-arrow-purple.svg",
    arrowSize: 9.07,
  },
};

type Props = {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
};

/**
 * Hexalog's primary button: deep-purple notched shape with a dotted divider
 * and a yellow arrow. The shape is the exact Figma vector, mirrored as in the design.
 */
export function NotchedButton({ href, children, variant = "cta", className = "" }: Props) {
  const v = variants[variant];
  return (
    <Link
      href={href}
      className={`group relative inline-flex h-[37px] shrink-0 items-center transition-transform duration-200 hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-bright ${className}`}
      style={{ width: v.width }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={v.bg}
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-[-6.01px] left-[-7px] h-[50.984px] max-w-none -scale-x-100 transition-[filter] group-hover:brightness-110"
        style={{ width: v.bgWidth }}
      />
      {[11, 16.5, 22].map((top) => (
        <span
          key={top}
          aria-hidden
          className={`absolute h-1 w-px ${v.dividerColor}`}
          style={{ left: v.divider, top }}
        />
      ))}
      <span className={`relative flex w-full items-center justify-between font-medium whitespace-nowrap ${variant === "yellow" ? "" : "text-[#eee]"} ${v.padding} ${v.text}`}>
        {children}
        <span
          aria-hidden
          className="relative flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          style={{ width: v.arrowBox, height: v.arrowBox }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={v.arrow} alt="" style={{ width: v.arrowSize, height: v.arrowSize }} />
        </span>
      </span>
    </Link>
  );
}
