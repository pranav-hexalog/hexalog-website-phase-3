/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

export function AnnouncementBar() {
  return (
    <div className="relative h-9 overflow-hidden bg-deep-purple">
      {/* Decorative hex pattern + glows (Figma "Announcement Bar"). */}
      <img
        src="/images/brand/announce-vector.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-[-141px] left-[-88px] h-[317px] w-[402px] max-w-none"
      />
      <img
        src="/images/brand/announce-vector.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-[-130.5px] right-[-52px] h-[317px] w-[402px] max-w-none"
      />
      <img
        src="/images/brand/announce-ellipse-1.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-[-52px] left-[calc(50%-508px)] h-[122px] w-[404px] max-w-none"
      />
      <img
        src="/images/brand/announce-ellipse-2.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-[-52px] left-[calc(50%+120px)] h-[122px] w-[323px] max-w-none"
      />

      <Link
        href="#"
        className="group relative flex h-full items-center justify-center gap-2 px-4 text-[13px] text-white sm:text-[14px]"
      >
        <span aria-hidden className="relative h-5 w-3.5 shrink-0 overflow-hidden">
          <img
            src="/images/brand/medal.png"
            alt=""
            className="absolute top-[-30.68%] left-[-48.52%] h-[137.93%] w-[198.22%] max-w-none"
          />
        </span>
        <span className="truncate">
          Hexalog raises <span className="font-medium text-accent-yellow">$20m Series A</span>
        </span>
        <img
          src="/images/icons/announce-link-icon.svg"
          alt=""
          aria-hidden
          className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
        />
      </Link>
    </div>
  );
}
