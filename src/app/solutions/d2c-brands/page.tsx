import type { Metadata } from "next";
import { HexalogWayFlight } from "@/components/immersive/hexalog-way/HexalogWayFlight";
import { RouteMapChain } from "@/components/immersive/route-map/RouteMapChain";
import { LogoRail } from "@/components/solutions/LogoRail";
import { MetricsBar } from "@/components/solutions/MetricsBar";
import { OmsShowcase } from "@/components/solutions/OmsShowcase";
import { PrefooterCard } from "@/components/solutions/PrefooterCard";
import { SolutionFaq } from "@/components/solutions/SolutionFaq";
import { SolutionHero } from "@/components/solutions/SolutionHero";
import { Testimonials } from "@/components/solutions/Testimonials";
import { WayComparison } from "@/components/solutions/WayComparison";
import { WhyChoose } from "@/components/solutions/WhyChoose";
import {
  brandLogos,
  chainStages,
  comparison,
  faqs,
  finalCta,
  hero,
  hexalogWaySteps,
  metrics,
  oms,
  testimonials,
  whyChoose,
} from "@/data/solutions/d2c";

export const metadata: Metadata = {
  title: "D2C brands",
  description: hero.intro,
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs
    .filter((f) => !f.placeholder)
    .map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
};

/** Solutions / D2C brands — Figma "Solutions / D2C brands | Hexalog — v3". */
export default function D2CBrandsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      {/* 01 */}
      <SolutionHero hero={hero} />
      {/* 02 */}
      <LogoRail title="D2C brands shipping with Hexalog" logos={brandLogos} />
      {/* 03 */}
      <MetricsBar metrics={metrics} />
      {/* 04 */}
      <WayComparison data={comparison} />
      {/* 05 — immersive: 3D route map following one shipment through the eight stages */}
      <RouteMapChain stages={chainStages} />
      {/* 06 */}
      <WhyChoose data={whyChoose} />
      {/* 07 */}
      <OmsShowcase data={oms} />
      {/* 08 — immersive: "The Hexalog Way" cargo-plane flight */}
      <HexalogWayFlight steps={hexalogWaySteps} />
      {/* Testimonials */}
      <Testimonials data={testimonials} />
      {/* FAQs */}
      <SolutionFaq faqs={faqs} cta={{ label: "Get a quote", href: "#" }} />
      {/* 12 — CTA */}
      <PrefooterCard
        titleLines={finalCta.titleLines}
        subtitle={finalCta.subtitle}
        primary={finalCta.primary}
        secondary={finalCta.secondary}
      />
    </>
  );
}
