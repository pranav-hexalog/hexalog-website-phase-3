/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import Link from "next/link";
import {
  companyLinks,
  contact,
  corporateOffice,
  legalEntities,
  resourceLinks,
  serviceLinks,
  socialLinks,
  type NavLink,
} from "@/data/navigation";

const heading = "text-[12px] leading-[18px] font-bold text-purple-cta";
const link = "text-[12px] leading-[16.8px] text-link-soft transition-colors hover:text-purple-cta";

function LinkColumn({ title, links, gap = "gap-4" }: { title: string; links: NavLink[]; gap?: string }) {
  return (
    <div className="flex flex-col gap-5">
      <h2 className={heading}>{title}</h2>
      <ul className={`flex flex-col ${gap}`}>
        {links.map((l) => (
          <li key={l.label} className="py-0.5">
            <Link href={l.href} className={link}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Widths of the seven "HEXALOG" letter vectors (Figma), as a share of the 1287px row. */
const letters = [172.665, 144.042, 187.73, 189.991, 131.056, 188.738, 182.444];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-white pt-14 lg:pt-[68px]">
      <div className="mx-auto w-full max-w-[1327px] px-5">
        {/* Row 1 — brand + certifications */}
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <Link href="/" aria-label="Hexalog home" className="relative ml-px block h-[70px] w-[316px] max-w-full shrink-0 lg:mt-[18px]">
            <img src="/images/brand/footer-logo-mark.svg" alt="" className="absolute top-0 left-0 h-[70px] w-[61px]" />
            <img
              src="/images/brand/footer-logo-wordmark.svg"
              alt=""
              className="absolute top-[7px] left-[86px] h-[32.46px] w-[230px] max-w-none"
            />
            <span className="absolute top-[52px] left-[86px] flex w-[230px] items-center gap-[18px] text-[14px] leading-[1.3] font-medium tracking-[-0.01em] text-muted">
              Simplify
              <img src="/images/brand/footer-dot.svg" alt="" className="size-0.5" />
              Supply
              <img src="/images/brand/footer-dot.svg" alt="" className="size-0.5" />
              Succeed
            </span>
          </Link>

          <div className="relative w-full max-w-[935px] overflow-hidden">
            <Image
              src="/images/footer/certification-strip.png"
              alt="Certifications and memberships: FFAI, JC Trans Premium, FIATA individual member, ISO 45001:2018, ISO 14001:2015, ISO 9001:2015, Global Logistics Alliance member, MoPSW certified"
              width={1870}
              height={213}
              sizes="(min-width: 1024px) 935px, 100vw"
              className="h-auto w-full min-w-[640px] lg:min-w-0"
            />
          </div>
        </div>

        {/* Row 2 — legal entities + link columns */}
        <div className="mt-14 flex flex-col gap-12 lg:mt-[68px] lg:flex-row lg:justify-between">
          <div className="ml-px flex w-full max-w-[332px] flex-col gap-12">
            <div className="flex flex-col gap-4">
              {legalEntities.map((e) => (
                <div key={e.cin} className="flex flex-col gap-1.5 text-[11px] leading-[18px]">
                  <p className="font-bold text-purple-cta">{e.name}</p>
                  <p className="text-link-soft">CIN - {e.cin}</p>
                </div>
              ))}
            </div>
            <div className="flex max-w-[260px] flex-col gap-[5px] text-[10px]">
              <p className="leading-[18px] font-bold text-purple-cta">CORPORATE OFFICE</p>
              <address className="leading-[19.5px] text-link-soft not-italic">{corporateOffice}</address>
            </div>
          </div>

          <nav aria-label="Footer" className="grid w-full grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-4 lg:flex lg:w-[796px] lg:shrink-0 lg:gap-10">
            <div className="lg:w-[176px]">
              <LinkColumn title="Services" links={serviceLinks} />
            </div>
            <div className="lg:w-[176px]">
              <LinkColumn title="Company" links={companyLinks} />
            </div>
            <div className="lg:w-[176px]">
              <LinkColumn title="Resources" links={resourceLinks} gap="gap-5" />
            </div>
            <div className="flex flex-col gap-5 lg:w-[176px]">
              <Link href="#" className={`flex items-center gap-1 ${heading}`}>
                Track
                <span aria-hidden className="flex size-3 items-center justify-center">
                  <img src="/images/icons/footer-track-arrow.svg" alt="" className="size-1.5" />
                </span>
              </Link>
              <ul className="flex flex-col gap-5 pt-1">
                <li>
                  <Link href="#" className={heading}>
                    Free Sign up
                  </Link>
                </li>
                <li>
                  <Link href="#" className={heading}>
                    Get Your Shipment Rate
                  </Link>
                </li>
                <li className="flex flex-col">
                  <Link href="#" className={heading}>
                    Need help?
                  </Link>
                  <Link href="#" className={`underline ${link}`}>
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        {/* Row 3 — copyright + socials */}
        <div className="mt-14 border-t border-purple-cta pt-6 lg:mx-1 lg:mt-[86px]">
          <div className="flex flex-col gap-4 text-[12px] leading-[18px] md:flex-row md:items-center md:justify-between">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-link-soft">
              <span>Copyright © 2026 All rights reserved | Hexalog</span>
              <span aria-hidden className="hidden px-1 text-purple-cta sm:inline">
                ·
              </span>
              <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className="hover:text-purple-cta">
                {contact.phone}
              </a>
              <span aria-hidden>·</span>
              <a href={`mailto:${contact.email}`} className="hover:text-purple-cta">
                {contact.email}
              </a>
            </p>
            <ul className="flex flex-wrap items-center gap-5">
              {socialLinks.map((s) => (
                <li key={s.label}>
                  <a href={s.href} className="flex items-center gap-1.5 text-purple-cta hover:opacity-75">
                    <img src={s.icon} alt="" style={{ width: s.size, height: s.size }} />
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Oversized HEXALOG wordmark */}
        <div aria-hidden className="mt-6 flex items-end gap-[1.1655%]">
          {letters.map((w, i) => (
            <img
              key={i}
              src={`/images/footer/footer-big-letter-${i + 1}.svg`}
              alt=""
              className="h-auto"
              style={{ width: `${(w / 1287) * 100}%` }}
            />
          ))}
        </div>
      </div>
    </footer>
  );
}
