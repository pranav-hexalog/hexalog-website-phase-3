import Link from "next/link";

type Props = {
  href: string;
  children: React.ReactNode;
  className?: string;
  /** Trailing icon (Figma: box icon by default, phone for "Talk to our team"). */
  icon?: string;
};

/** Frosted lavender secondary button with a trailing icon ("See how it works", "Talk to our team"). */
export function GhostButton({ href, children, className = "", icon = "/images/icons/box-icon.svg" }: Props) {
  return (
    <Link
      href={href}
      className={`inline-flex h-[37px] w-[157px] shrink-0 items-center justify-center gap-1.5 rounded-lg border-[0.5px] border-white bg-lavender/80 p-px text-[14px] leading-[16.8px] font-medium whitespace-nowrap text-purple-cta backdrop-blur-[4px] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className}`}
    >
      {children}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon} alt="" aria-hidden className="size-4" />
    </Link>
  );
}
