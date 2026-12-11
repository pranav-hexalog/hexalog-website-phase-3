/**
 * Copy + asset paths for /solutions/d2c-brands.
 * Source: Figma "Solutions / D2C brands | Hexalog — v3" (Work Area, node 40000155:2130).
 */

/** Shapes match the props of RouteMapChain / HexalogWayFlight (src/components/immersive). */
export type ChainStage = { label: string; sub: string; icon: string };
export type WayStep = { num: string; title: string; duration: string; body: string };

const A = "/solutions";

export const hero = {
  breadcrumb: "D2C brands",
  titleLines: ["Cross-border built for how", "D2C brands"] as readonly [string, string],
  highlight: "actually ship.",
  intro:
    "Small lots, fast cycles, channel-ready prep and returns — inbound from your suppliers and outbound to your customers, on one contract with order-level visibility in your own OMS.",
  cta: { label: "Get a quote", href: "#" },
  images: {
    packing: { src: `${A}/d2c/hero-packing-v2.png`, alt: "Hexalog team member packing an order in a purple-branded warehouse" },
    labelling: { src: `${A}/d2c/hero-tape-v2.png`, alt: "Sealing a shipping carton with purple Hexalog tape" },
    rider: { src: `${A}/d2c/hero-scooter-v2.png`, alt: "Hexalog delivery rider on a purple scooter in a residential street" },
  },
};

/** `crop` positions an oversized source image inside the logo box (Figma image crop). */
export type BrandLogo = {
  name: string;
  src: string;
  width: number;
  height: number;
  crop?: { left: string; top: string; width: string; height: string };
};

/** Logo rail — each logo sits on the purple container-door tile (Figma "BrandLogo"). */
export const brandLogos: BrandLogo[] = [
  { name: "Actually Fair", src: `${A}/logos/actually-fair.png`, width: 169, height: 60 },
  { name: "Krvvy", src: `${A}/logos/krvvy.png`, width: 110, height: 55 },
  { name: "Miraggio", src: `${A}/logos/miraggio.png`, width: 146, height: 52 },
  { name: "Miss Mosa", src: `${A}/logos/miss-mosa.svg`, width: 77, height: 45 },
  {
    name: "Niyara",
    src: `${A}/logos/niyara.png`,
    width: 129,
    height: 42,
    crop: { left: "-22.4%", top: "-171.06%", width: "143.8%", height: "442.42%" },
  },
  { name: "Kidbea", src: `${A}/logos/kidbea.png`, width: 122, height: 45 },
  {
    name: "Brand partner",
    src: `${A}/logos/white-transparent.png`,
    width: 194,
    height: 34,
    crop: { left: "0%", top: "-235.56%", width: "100%", height: "568.89%" },
  },
];

/** `sup` units sit at the top of the figure (12 %, 500 +); `base` units sit on the baseline (1.5 days). */
export type Metric = { value: string; unit: string; unitPos: "sup" | "base"; unitSize: "sm" | "lg"; label: string; caption: string; line: string };

export const metrics: Metric[] = [
  { value: "12", unit: "%", unitPos: "sup", unitSize: "sm", label: "On-time delivery", caption: "Across every lane", line: `${A}/d2c/metric-line-1.svg` },
  { value: "1.5", unit: "days", unitPos: "base", unitSize: "sm", label: "Door-to-door transit", caption: "Median, both directions", line: `${A}/d2c/metric-line-2.svg` },
  { value: "02", unit: "days", unitPos: "base", unitSize: "sm", label: "Returns restocked", caption: "Inspected and graded", line: `${A}/d2c/metric-line-3.svg` },
  { value: "500", unit: "+", unitPos: "sup", unitSize: "lg", label: "Markets served", caption: "In and out of India", line: `${A}/d2c/metric-line-3.svg` },
];

/**
 * 04 — "With / Without Hexalog" comparison (behaviour + visuals mirror hexalog.in's wayComparisonV2).
 * Heading is shared; the yellow swash jumps between its two halves. Card text is the D2C copy from Figma.
 */
export type CompareCard = {
  /** Icon base name in /public/solutions/compare — `${icon}.svg` and `${icon}Strike.svg`. */
  icon: string;
  with: { title: string; body: string };
  without: { title: string; body: string };
};

export const comparison = {
  heading: { traditional: "The Traditional Way", hexalog: "The Hexalog Way" },
  cards: [
    {
      icon: "HeadphoneMic",
      with: { title: "One partner, both directions", body: "Inbound and outbound on one contract." },
      without: { title: "Three vendors, one order", body: "Aggregator, forwarder and a prep vendor." },
    },
    {
      icon: "Crane",
      with: { title: "New markets, same contract", body: "Add lanes without a new vendor hunt." },
      without: { title: "A new vendor per market", body: "Every new market starts from scratch." },
    },
    {
      icon: "Warehouse",
      with: { title: "Channel-ready prep", body: "Kitting and labelling to channel spec." },
      without: { title: "Stock arrives unprepped", body: "Out again to be labelled for its channel." },
    },
    {
      icon: "Shield",
      with: { title: "Landed cost up front", body: "Your customer pays once, at checkout." },
      without: { title: "Duty at the door", body: "Fees land on your customer at delivery." },
    },
    {
      icon: "Location",
      with: { title: "Order-level tracking", body: "Supplier floor to doorstep, in one view." },
      without: { title: "Tracking goes dark", body: "Stops at the port, restarts at dispatch." },
    },
    {
      icon: "ArrowRev",
      with: { title: "Returns restocked", body: "Inspected and graded on the same floor." },
      without: { title: "Returns become dead stock", body: "Sitting in someone else’s warehouse." },
    },
  ] satisfies CompareCard[],
};

/** Section 05 — immersive route map (stages also drive the static fallback card). */
export const chainStages: ChainStage[] = [
  { label: "Factory", sub: "Your supplier", icon: `${A}/chain/factory.svg` },
  { label: "Consolidation", sub: "Supplier pickup", icon: `${A}/chain/consolidation.svg` },
  { label: "Freight", sub: "Air · Sea · Express", icon: `${A}/chain/freight.svg` },
  { label: "Customs", sub: "In-house licence", icon: `${A}/chain/customs.svg` },
  { label: "Warehousing", sub: "Close to demand", icon: `${A}/chain/warehousing.svg` },
  { label: "Value-add", sub: "Kitting · Labelling", icon: `${A}/chain/value-add.svg` },
  { label: "Last mile", sub: "Doorstep, both ways", icon: `${A}/chain/last-mile.svg` },
  { label: "Doorstep", sub: "Your customer", icon: `${A}/chain/doorstep.svg` },
];

export const whyChoose = {
  heading: "Why D2C brands ",
  highlight: "choose Hexalog",
  intro: "An operating model built around small lots, fast cycles and returns.",
  cards: [
    { title: "Your customer never gets a surprise bill at the door", body: "Backed by: in-house customs, landed cost quoted before dispatch", icon: `${A}/why/icon-receipt.svg` },
    { title: "Stock that arrives ready for the channel it’s going to", body: "Backed by: 40,000 sq ft VAC — kitting, labelling, marketplace prep", icon: `${A}/why/icon-sparkle.svg` },
    { title: "Returns that come back as sellable stock", body: "Backed by: inspection, grading and restocking on the same floor", icon: `${A}/why/icon-returns.svg` },
    { title: "A new market without a new vendor hunt", body: "Backed by: live lanes in both directions on one contract", icon: `${A}/why/icon-shield.svg` },
  ],
};

export const oms = {
  highlight: "Hexalog OMS",
  heading: " - one platform for everything your supply chain runs on",
  /** Screens stack on scroll. TODO: screens 2 and 3 reuse screen 1 until the new OMS images arrive. */
  screens: [
    {
      src: `${A}/oms/oms-screenshot.png`,
      alt: "Hexalog OMS instant quote screen: pick air or sea, enter origin, destination, weight and incoterm, then search rates.",
    },
    { src: `${A}/oms/oms-screenshot.png`, alt: "Hexalog OMS screen (placeholder — final image to come)." },
    { src: `${A}/oms/oms-screenshot.png`, alt: "Hexalog OMS screen (placeholder — final image to come)." },
  ],
};

/** Section 08 — immersive "The Hexalog Way" (copy from Figma v3). */
export const hexalogWaySteps: WayStep[] = [
  { num: "01", title: "Lane & cost audit", duration: "__ days", body: "We review a current lane end to end and show the landed cost against what you pay today." },
  { num: "02", title: "Solution design & SLA", duration: "__ days", body: "We design the stages, routing and SLA for your volumes, with one named account team accountable for all of it." },
  { num: "03", title: "Onboarding & system setup", duration: "__ days", body: "Your team gets OMS access, and we connect your ERP or work inside the OMS, whichever you prefer." },
  { num: "04", title: "Go live & account review", duration: "Ongoing", body: "Shipments move on the agreed SLA, with regular account reviews against cost, time and exceptions." },
];

export type Testimonial = {
  brand: string;
  logo?: string;
  video?: { poster: string; href: string };
  quote: string;
  name: string;
  role: string;
  metric?: { value: string; label: string };
  /** True while the quote is still placeholder copy. */
  placeholder?: boolean;
};

const testimonialItems: Testimonial[] = [
    {
      brand: "NEWME",
      logo: `${A}/testimonials/newme-logo.png`,
      video: { poster: `${A}/testimonials/video-newme.png`, href: "#" },
      quote:
        "“We launch new styles every week, so every delay impacts our business. Hexalog keeps our shipments moving with faster customs clearance, reliable delivery, and complete visibility across the supply chain.”",
      name: "Sumit Jasoria,",
      role: "Co-founder & CEO · NEWME",
      metric: { value: "20.8%", label: "Faster customs clearance" },
    },
    // TODO: real quotes for these brands aren't in Figma yet.
    { brand: "DailyObjects", quote: "Testimonial coming soon.", name: "DailyObjects", role: "", placeholder: true },
  { brand: "Frido", quote: "Testimonial coming soon.", name: "Frido", role: "", placeholder: true },
];

export const testimonials = {
  heading: ["Here’s what ", "200+ brands", " have to say"] as readonly [string, string, string],
  items: testimonialItems as Testimonial[],
};

const FAQ_PLACEHOLDER =
  "Answer coming soon. Our team is finalising this response — in the meantime, reach out to customer.support@hexalog.in and we'll get back to you quickly.";

export type SolutionFaq = { question: string; answer: string; placeholder?: boolean };

export const faqs: SolutionFaq[] = [
  {
    question: "What are your payment terms?",
    answer:
      "Hexalog provides a single consolidated invoice covering freight, customs duties, fulfillment, value-added services, and last-mile delivery — no separate vendor invoices, no surprise surcharges. Pricing is agreed upfront and tied to your specific shipment profile, corridors, and volume. Payment terms (advance, credit, or milestone-based) are defined during onboarding.",
  },
  ...[
    "What SLAs do you commit to?",
    "Which countries and markets do you serve?",
    "How do you handle insurance and liability?",
    "What happens if we decide to stop working with Hexalog?",
    "Do we integrate once, or with every logistics partner?",
    "How is Hexalog different from a standard freight forwarder?",
    "Can I track my shipments in real time?",
    "Which India–international trade corridors does Hexalog specialise in?",
  ].map((question) => ({ question, answer: FAQ_PLACEHOLDER, placeholder: true })),
];

export const finalCta = {
  titleLines: ["Send us one shipment.", "See the landed cost before you commit."] as [string, string],
  subtitle: [
    "One dashboard. One invoice. One team that owns it all - freight, customs, fulfilment, last mile.",
    "No juggling. No surprises.",
  ] as [string, string],
  primary: { label: "Get a quote", href: "#" },
  secondary: { label: "Talk to our team", href: "#", icon: "/images/icons/phone.svg" },
};

export const d2cContent: import("./types").SolutionContent = {
  slug: "d2c-brands",
  name: "D2C brands",
  hero,
  logoRailTitle: "D2C brands shipping with Hexalog",
  brandLogos,
  metrics,
  comparison,
  chainStages,
  whyChoose,
  oms,
  waySteps: hexalogWaySteps,
  testimonials,
  faqs,
  finalCta,
};
