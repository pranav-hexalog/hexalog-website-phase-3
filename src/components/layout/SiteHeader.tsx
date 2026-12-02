"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { primaryNav, type NavItem } from "@/data/navigation";
import { NotchedButton } from "@/components/ui/NotchedButton";
import { Logo } from "./Logo";

const navLabel = "text-[13px] leading-[15.6px] font-medium text-nav";

function Chevron({ open }: { open?: boolean }) {
  return (
    <span aria-hidden className="flex size-3 items-center justify-center">
      <img
        src="/images/icons/chevron-down.svg"
        alt=""
        className={`h-1 w-[7px] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      />
    </span>
  );
}

function TrackArrow() {
  return (
    <span aria-hidden className="flex size-3 items-center justify-center">
      <img src="/images/icons/track-arrow.svg" alt="" className="size-1.5" />
    </span>
  );
}

function DesktopMenu({ item }: { item: Extract<NavItem, { kind: "menu" }> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1 rounded-lg p-2 transition-colors hover:bg-lavender ${navLabel}`}
      >
        {item.label}
        <Chevron open={open} />
      </button>
      <div
        className={`absolute top-full left-1/2 z-50 -translate-x-1/2 pt-2 transition-all duration-150 ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
        }`}
      >
        <ul className="min-w-[200px] rounded-[10px] bg-white p-1.5 shadow-nav">
          {item.items.map((link) => (
            <li key={link.label}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                className="block rounded-md px-3 py-2 text-[13px] font-medium whitespace-nowrap text-nav transition-colors hover:bg-lavender hover:text-purple-cta"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function MobileMenu({ onNavigate }: { onNavigate: () => void }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <nav aria-label="Mobile" className="absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-80px)] overflow-y-auto rounded-[10px] bg-white p-2 shadow-nav lg:hidden">
      <ul>
        {primaryNav.map((item) => (
          <li key={item.label} className="border-b border-lavender last:border-b-0">
            {item.kind === "link" ? (
              <Link
                href={item.href}
                onClick={onNavigate}
                className="flex items-center gap-1 px-3 py-3 text-[15px] font-medium text-nav"
              >
                {item.label}
                {item.external && <TrackArrow />}
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  aria-expanded={expanded === item.label}
                  onClick={() => setExpanded((v) => (v === item.label ? null : item.label))}
                  className="flex w-full items-center justify-between px-3 py-3 text-[15px] font-medium text-nav"
                >
                  {item.label}
                  <Chevron open={expanded === item.label} />
                </button>
                <div className="collapsible" data-open={expanded === item.label}>
                  <ul>
                    {item.items.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          onClick={onNavigate}
                          className="block px-6 py-2 text-[14px] text-nav/80 hover:text-purple-cta"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-4 px-3 pt-3 pb-1">
        <Link href="#" onClick={onNavigate} className={navLabel}>
          Sign in
        </Link>
        <NotchedButton href="#" variant="nav">
          Get a quote
        </NotchedButton>
      </div>
    </nav>
  );
}

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile menu on route change.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
  }

  return (
    <div className="sticky top-0 z-50 px-4 pt-3 sm:px-6 lg:px-10">
      <div className="relative mx-auto max-w-[1360px]">
        <div className="flex h-12 items-center justify-between rounded-[10px] bg-white py-1.5 pr-1.5 pl-5 shadow-nav">
          <div className="flex w-[234px] items-center">
            <Logo />
          </div>

          <nav aria-label="Primary" className="hidden items-center gap-3 lg:flex">
            {primaryNav.map((item) =>
              item.kind === "menu" ? (
                <DesktopMenu key={item.label} item={item} />
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-1 rounded-lg p-2 transition-colors hover:bg-lavender ${navLabel}`}
                >
                  {item.label}
                  {item.external && <TrackArrow />}
                </Link>
              ),
            )}
          </nav>

          <div className="hidden items-center gap-4 lg:flex">
            <Link href="#" className={`rounded-lg p-2 transition-colors hover:bg-lavender ${navLabel}`}>
              Sign in
            </Link>
            <NotchedButton href="#" variant="nav">
              Get a quote
            </NotchedButton>
          </div>

          <button
            type="button"
            className="flex size-9 items-center justify-center rounded-lg text-deep-purple hover:bg-lavender lg:hidden"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
              {mobileOpen ? (
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>

        {mobileOpen && <MobileMenu onNavigate={() => setMobileOpen(false)} />}
      </div>
    </div>
  );
}
