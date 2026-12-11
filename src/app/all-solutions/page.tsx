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
import { brandLogos, testimonials } from "@/data/solutions/d2c";
import { blog, faqs, services, tools } from "@/data/services";
import { closing, founders, hero, intro, segments, stack } from "@/data/allSolutions";

export const metadata: Metadata = { title: "All solutions", description: hero.intro.join(" ") };

/** Section order follows Figma "All Solutions v1" (40000343:12765): stacked cards first, services grid second. */
export default function Page() {
  return (
    <>
      <HubHero hero={hero} />
      <SegmentStack stack={stack} segments={segments} id="solutions-stack-heading" />
      <ServiceGrid intro={intro} services={services} standalone />
      <ToolsStrip tools={tools} />
      <Testimonials data={testimonials} />
      <LogoRail title="Brands shipping with Hexalog" logos={brandLogos} />
      <FounderStack data={founders} />
      <HubFaq faqs={faqs} cta={{ label: "Get a quote", href: "#" }} />
      <BlogCards blog={blog} />
      <PrefooterCard titleLines={closing.titleLines} subtitle={closing.subtitle} primary={closing.primary} secondary={closing.secondary} />
    </>
  );
}
