import type { Metadata } from "next";
import { BlogCards } from "@/components/hub/BlogCards";
import { FounderStack } from "@/components/hub/FounderStack";
import { HubFaq } from "@/components/hub/HubFaq";
import { HubHero } from "@/components/hub/HubHero";
import { SegmentStack } from "@/components/hub/SegmentStack";
import { ServiceGrid } from "@/components/hub/ServiceGrid";
import { ToolsStrip } from "@/components/hub/ToolsStrip";
import { LogoRail } from "@/components/solutions/LogoRail";
import { PrefooterCard } from "@/components/solutions/PrefooterCard";
import { Testimonials } from "@/components/solutions/Testimonials";
import { brandLogos, finalCta, testimonials } from "@/data/solutions/d2c";
import { blog, faqs, founders, hero, intro, segments, services, stack, tools } from "@/data/services";

export const metadata: Metadata = { title: "All services", description: hero.intro.join(" ") };

/** Section order follows Figma "All Services - Second Refinement" (40000237:12271). */
export default function Page() {
  return (
    <>
      <HubHero hero={hero} />
      <ServiceGrid intro={intro} services={services} />
      <SegmentStack stack={stack} segments={segments} />
      <ToolsStrip tools={tools} />
      {/* Same "200+ brands" testimonials as D2C (auto-rotates, 6s per brand). */}
      <Testimonials data={testimonials} />
      <FounderStack data={founders} />
      <LogoRail title="Brands shipping with Hexalog" logos={brandLogos} />
      <HubFaq faqs={faqs} cta={{ label: "Get a quote", href: "#" }} />
      <BlogCards blog={blog} />
      {/* TODO: Figma pre-footer is a flat image; D2C copy until real copy is supplied. */}
      <PrefooterCard titleLines={finalCta.titleLines} subtitle={finalCta.subtitle} primary={finalCta.primary} secondary={finalCta.secondary} />
    </>
  );
}
