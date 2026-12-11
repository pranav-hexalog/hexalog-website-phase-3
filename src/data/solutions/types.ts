import type {
  BrandLogo,
  ChainStage,
  ChainSummary,
  Metric,
  SolutionFaq,
  WayStep,
  WayArrival,
  comparison,
  finalCta,
  hero,
  oms,
  testimonials,
  whyChoose,
} from "./d2c";

/** Everything one Solutions page needs. D2C, Enterprise and MSME all share this shape. */
export type SolutionContent = {
  /** Route slug, e.g. "d2c-brands". */
  slug: string;
  name: string;
  hero: typeof hero;
  logoRailTitle: string;
  brandLogos: BrandLogo[];
  metrics: Metric[];
  comparison: typeof comparison;
  chainStages: ChainStage[];
  chainSummary: ChainSummary;
  whyChoose: typeof whyChoose;
  oms: typeof oms;
  waySteps: WayStep[];
  wayArrival: WayArrival;
  testimonials: typeof testimonials;
  faqs: SolutionFaq[];
  /** "Explore other solutions" cards (Enterprise + MSME only). */
  explore?: { heading: [string, string]; cards: { title: string; body: string; href: string }[] };
  finalCta: typeof finalCta;
};
