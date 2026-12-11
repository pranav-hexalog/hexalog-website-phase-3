import { HexalogWayFlight } from "@/components/immersive/hexalog-way/HexalogWayFlight";
import { RouteMapChain } from "@/components/immersive/route-map/RouteMapChain";
import type { SolutionContent } from "@/data/solutions/types";
import { ExploreSolutions } from "./ExploreSolutions";
import { LogoRail } from "./LogoRail";
import { MetricsBar } from "./MetricsBar";
import { OmsShowcase } from "./OmsShowcase";
import { PrefooterCard } from "./PrefooterCard";
import { SolutionFaq } from "./SolutionFaq";
import { SolutionHero } from "./SolutionHero";
import { Testimonials } from "./Testimonials";
import { WayComparison } from "./WayComparison";
import { WhyChoose } from "./WhyChoose";

/** One Solutions page (D2C / Enterprise / MSME): same sections, different content. */
export function SolutionPage({ c }: { c: SolutionContent }) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faqs
      .filter((f) => !f.placeholder)
      .map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <SolutionHero hero={c.hero} />
      <LogoRail title={c.logoRailTitle} logos={c.brandLogos} />
      <MetricsBar metrics={c.metrics} />
      <WayComparison data={c.comparison} />
      <RouteMapChain stages={c.chainStages} summary={c.chainSummary} />
      <WhyChoose data={c.whyChoose} />
      <OmsShowcase data={c.oms} />
      <HexalogWayFlight steps={c.waySteps} arrival={c.wayArrival} />
      <Testimonials data={c.testimonials} />
      {c.explore && <ExploreSolutions data={c.explore} />}
      <SolutionFaq faqs={c.faqs} cta={{ label: "Get a quote", href: "#" }} />
      <PrefooterCard
        titleLines={c.finalCta.titleLines}
        subtitle={c.finalCta.subtitle}
        primary={c.finalCta.primary}
        secondary={c.finalCta.secondary}
      />
    </>
  );
}
