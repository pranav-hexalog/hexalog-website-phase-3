/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Image from "next/image";
import { FaqExplorer } from "@/components/faq/FaqExplorer";
import { CtaBanner } from "@/components/ui/CtaBanner";
import { PageHero } from "@/components/ui/PageHero";
import { faqCategories } from "@/data/faq";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Straight answers on freight, customs clearance, warehousing and tracking for the China–India corridor — from the team that moves it.",
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqCategories.flatMap((c) =>
    c.items
      .filter((i) => !i.placeholder)
      .map((i) => ({
        "@type": "Question",
        name: i.question,
        acceptedAnswer: { "@type": "Answer", text: i.answer },
      })),
  ),
};

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <PageHero
        breadcrumb="FAQ"
        title="Frequently Asked Questions"
        intro="Straight answers on freight, customs clearance, warehousing and tracking for the China–India corridor — from the team that moves it."
        illustration={{
          src: "/images/illustrations/faq-hero-illustration.png",
          intrinsic: { width: 4096, height: 2421 },
          frame: { left: 675, top: 231, width: 511, height: 349 },
          crop: { left: "-43.11%", top: "-29.96%", width: "178.55%", height: "154.3%" },
          glow: { left: 739, top: 231 },
        }}
      />

      {/* Lavender body — Figma "Section" (4867px tall at desktop). */}
      <section className="relative bg-lavender pt-10 pb-24 sm:pt-20 lg:pb-[288px]">
        <div className="relative mx-auto w-full max-w-[1240px] px-5">
          {/* Peeking Hexanaut beside the first question. */}
          <div aria-hidden className="pointer-events-none absolute top-[65px] right-[-39px] z-10 hidden h-[184px] w-[130px] xl:block">
            <Image src="/images/illustrations/mascot-peek.png" alt="" fill sizes="130px" className="object-cover" />
          </div>

          <FaqExplorer categories={faqCategories} defaultOpen={["what-is-hexalog"]} railStopOffset={470} />
        </div>

        {/* Flying Hexanaut, light trail and cloud — bottom-left flourish (desktop only). */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden xl:block">
          <img
            src="/images/illustrations/mascot-trail.svg"
            alt=""
            className="absolute bottom-[-112.7px] left-[-127px] h-[401.12px] w-[397.72px] max-w-none"
          />
          <div className="absolute bottom-[204px] left-[-13px] h-[533px] w-[383px]">
            <Image src="/images/illustrations/mascot-flying.png" alt="" fill sizes="383px" className="object-cover" />
          </div>
          <img
            src="/images/illustrations/cloud.svg"
            alt=""
            className="absolute bottom-[-82.2px] left-[-50px] h-[233.21px] w-[364.2px] max-w-none"
          />
          <span className="absolute bottom-[-59.9px] left-[-113px] size-[103.87px] rounded-full bg-white" />
          <span className="absolute bottom-[-59.9px] left-[289px] size-[103.87px] rounded-full bg-white" />
        </div>
      </section>

      <div className="relative bg-white pt-40 pb-20 lg:pt-[186px]">
        <CtaBanner
          titleLines={["Still have questions?", "Get them answered now"]}
          subtitle="Our logistics experts are here to help."
          primary={{ label: "Contact us", href: "#" }}
          mascot="/images/illustrations/mascot-ticket.png"
        />
      </div>
    </>
  );
}
