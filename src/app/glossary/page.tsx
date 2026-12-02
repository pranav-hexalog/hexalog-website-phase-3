import type { Metadata } from "next";
import Image from "next/image";
import { GlossaryExplorer } from "@/components/glossary/GlossaryExplorer";
import { CtaBanner } from "@/components/ui/CtaBanner";
import { PageHero } from "@/components/ui/PageHero";
import { glossaryTerms } from "@/data/glossary";

export const metadata: Metadata = {
  title: "Cross-border Logistics Glossary",
  description:
    "Every term you will meet on a China–India shipment — customs, freight, documentation and duty — explained in plain English, with the India-specific rule that actually applies.",
};

const glossaryJsonLd = {
  "@context": "https://schema.org",
  "@type": "DefinedTermSet",
  name: "Cross-border Logistics Glossary",
  hasDefinedTerm: glossaryTerms
    .filter((t) => !t.placeholder)
    .map((t) => ({ "@type": "DefinedTerm", name: t.title, description: t.definition })),
};

export default function GlossaryPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(glossaryJsonLd) }} />

      <PageHero
        breadcrumb="Glossary"
        title="Cross-border Logistics Glossary"
        intro="Every term you will meet on a China–India shipment — customs, freight, documentation and duty — explained in plain English, with the India-specific rule that actually applies."
        illustration={{
          src: "/images/illustrations/glossary-hero-illustration.png",
          intrinsic: { width: 1670, height: 942 },
          frame: { left: 713, top: 255, width: 515, height: 323 },
          crop: { left: "-71.3%", top: "-63.51%", width: "242.03%", height: "217.55%" },
          glow: { left: 742, top: 213 },
        }}
      />

      <section className="relative bg-lavender pt-10 pb-20 sm:pt-20 lg:pb-[88px]">
        <div className="relative mx-auto w-full max-w-[1240px] px-5">
          {/* Peeking Hexanaut at the top-right of the term list. */}
          <div aria-hidden className="pointer-events-none absolute top-[59px] right-[-38px] z-20 hidden h-[184px] w-[130px] xl:block">
            <Image src="/images/illustrations/mascot-peek.png" alt="" fill sizes="130px" className="object-cover" />
          </div>

          <GlossaryExplorer terms={glossaryTerms} defaultOpen={[glossaryTerms[0].id]} />
        </div>

        <div className="pt-40 lg:pt-[171px]">
          <CtaBanner
            titleLines={["Have a question, not a", "definition?"]}
            subtitle="Answers on pricing, documents, timelines and how shipping with Hexalog works."
            primary={{ label: "Open FAQs", href: "/faq" }}
            mascot="/images/illustrations/mascot-ticket-glossary.png"
            washHeight={293}
            mascotRight={37.5}
          />
        </div>
      </section>
    </>
  );
}
