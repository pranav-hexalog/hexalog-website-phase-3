/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

/** Header logo — 106.844 × 23 (mark + wordmark vectors from Figma). */
export function Logo() {
  return (
    <Link href="/" aria-label="Hexalog home" className="relative block h-[23px] w-[106.844px] shrink-0">
      <img
        src="/images/brand/logo-mark.svg"
        alt=""
        className="absolute inset-y-0 left-0 h-full w-[18.64%] max-w-none"
      />
      <img
        src="/images/brand/logo-wordmark.svg"
        alt=""
        className="absolute top-[24.68%] right-[0.01%] bottom-[24.67%] left-[23.86%] h-[50.65%] w-[76.13%] max-w-none"
      />
    </Link>
  );
}
