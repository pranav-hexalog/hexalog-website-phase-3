/**
 * Copy + asset paths for /solutions/d2c-brands.
 * Source: Figma "Solutions / D2C brands | Hexalog — v3" (Work Area, node 40000155:2130).
 */

/** Shapes match the props of RouteMapChain / HexalogWayFlight (src/components/immersive). */
export type ChainStage = {
  label: string;
  sub: string;
  icon: string;
  /** Pin label under the stage name, e.g. "Shenzhen". */
  place: string;
  /** Tracking-card event once the shipment arrives: [what happened, where]. */
  event: [string, string];
  /** Proof line shown with the Hexalog mark while this stage is active. */
  proof: string;
};
/** Closing screen of the route map ("Hexalog makes it all possible"). */
export type ChainSummary = {
  titleLines: [string, string];
  sub: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};
export type WayStep = {
  num: string;
  title: string;
  duration: string;
  body: string;
  /** Proof line under the cockpit message (Hexalog Way flight). */
  proof?: string;
  /** Row on the cockpit's Hexalog OMS screen: [label, value once the step is done]. */
  oms?: [string, string];
};
/** Closing panel once the freighter has landed in Mumbai. */
export type WayArrival = {
  titleLines: [string, string];
  sub: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};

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
// Place names, events and the shipment are illustrative (prototype copy, TODO confirm).
// Proof figures come from Hexalog's service-card copy.
export const chainStages: ChainStage[] = [
  { label: "Factory", sub: "Your supplier", icon: `${A}/chain/factory.svg`, place: "Shenzhen", event: ["Picked up from your supplier", "Shenzhen"], proof: "One contract from the factory gate onwards" },
  { label: "Consolidation", sub: "Supplier pickup", icon: `${A}/chain/consolidation.svg`, place: "Shenzhen hub", event: ["Consolidated at hub", "Shenzhen"], proof: "Several suppliers, one consolidated shipment" },
  { label: "Freight", sub: "Air · Sea · Express", icon: `${A}/chain/freight.svg`, place: "Yantian → Nhava Sheva", event: ["Departed by sea", "Yantian port"], proof: "80+ international trade corridors" },
  { label: "Customs", sub: "In-house licence", icon: `${A}/chain/customs.svg`, place: "Nhava Sheva", event: ["Bill of entry filed · cleared", "Nhava Sheva"], proof: "Customs in-house, across 15+ regulatory frameworks" },
  { label: "Warehousing", sub: "Close to demand", icon: `${A}/chain/warehousing.svg`, place: "Bhiwandi", event: ["Received and stocked", "Bhiwandi DC"], proof: "Up to 99.5% inventory accuracy" },
  { label: "Value-add", sub: "Kitting · Labelling", icon: `${A}/chain/value-add.svg`, place: "Bhiwandi", event: ["Kitted and labelled", "Bhiwandi"], proof: "One inventory batch, market-ready for every channel" },
  { label: "Last mile", sub: "Doorstep, both ways", icon: `${A}/chain/last-mile.svg`, place: "Mumbai", event: ["Out for delivery", "Mumbai"], proof: "97% on-time delivery across metro cities" },
  { label: "Doorstep", sub: "Your customer", icon: `${A}/chain/doorstep.svg`, place: "Mumbai", event: ["Delivered · returns enabled", "Mumbai"], proof: "Returns picked up from the same door" },
];

// TODO confirm the "1 contract / 1 invoice" claim before launch.
export const chainSummary: ChainSummary = {
  titleLines: ["Hexalog makes", "it all possible."],
  sub: "Eight stages that usually mean eight vendors. With Hexalog, they run as one.",
  primary: { label: "Get a quote for your lane", href: "#" },
  secondary: { label: "Track a shipment", href: "#" },
};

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
// Proof lines and OMS rows are placeholder copy written for these steps (TODO confirm).
export const hexalogWaySteps: WayStep[] = [
  { num: "01", title: "Lane & cost audit", duration: "__ days", body: "We review a current lane end to end and show the landed cost against what you pay today.", proof: "80+ international trade corridors priced", oms: ["Lane audit", "Landed cost vs today ✓"] },
  { num: "02", title: "Solution design & SLA", duration: "__ days", body: "We design the stages, routing and SLA for your volumes, with one named account team accountable for all of it.", proof: "One named team, one SLA", oms: ["SLA", "Freight · Customs · Last mile"] },
  { num: "03", title: "Onboarding & system setup", duration: "__ days", body: "Your team gets OMS access, and we connect your ERP or work inside the OMS, whichever you prefer.", proof: "Every order in one OMS", oms: ["Systems", "OMS ✓   Store sync ✓"] },
  { num: "04", title: "Go live & account review", duration: "Ongoing", body: "Shipments move on the agreed SLA, with regular account reviews against cost, time and exceptions.", proof: "Order-level tracking, supplier floor to doorstep", oms: ["Order #1001", "In transit · SZX → BOM"] },
];

export const wayArrival: WayArrival = {
  titleLines: ["Landed in Mumbai.", "Your first shipment moves."],
  sub: "Hexalog makes it all possible, from your first quote to your customer's door.",
  primary: { label: "Get a quote for your lane", href: "#" },
  secondary: { label: "Talk to our team", href: "#" },
};

export type Testimonial = {
  brand: string;
  logo?: string;
  video?: { poster: string; href: string };
  quote: string;
  name: string;
  role: string;
  metric?: { value: string; label: string };
  /** Logo position inside the brand card (Figma px); defaults to a 116px square at 12,9. */
  logoBox?: { top: number; left: number; width: number; height: number };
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
    },
    {
      brand: "DailyObjects",
      logo: `${A}/testimonials/dailyobjects-wordmark.png`,
      logoBox: { top: 40, left: 22, width: 228, height: 46 },
      video: { poster: `${A}/testimonials/video-dailyobjects.png`, href: "#" },
      quote:
        "“Managing multiple logistics partners was slowing us down. With Hexalog, we have one contract, predictable landed costs, and a single team managing our entire cross-border supply chain.”",
      name: "Pankaj Garg,",
      role: "Founder & CEO · DailyObjects",
    },
    {
      brand: "Frido",
      logo: `${A}/testimonials/frido-logo.png`,
      logoBox: { top: 32, left: 24, width: 116, height: 55 },
      video: { poster: `${A}/testimonials/video-frido.png`, href: "#" },
      quote:
        "“Our China operations used to demand constant follow-ups. Today, Hexalog manages everything from origin pickup to warehouse delivery, giving us complete peace of mind.”",
      name: "Ganesh Sonawane,",
      role: "CEO · Frido",
    },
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
  chainSummary,
  whyChoose,
  oms,
  waySteps: hexalogWaySteps,
  wayArrival,
  testimonials,
  faqs,
  finalCta,
};
