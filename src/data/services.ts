/**
 * Copy + asset paths for /services (All services).
 * Source: Figma "All Services - Second Refinement" (Work Area, node 40000237:12271).
 */
const A = "/services";

export type HubHero = {
  crumbs: { label: string; href?: string }[];
  /** Title = lead + a no-wrap tail ending in the highlighted words. */
  titleLead: string;
  titleTail: string;
  highlight: string;
  intro: readonly [string, string];
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};

export const hero: HubHero = {
  crumbs: [{ label: "Home", href: "/" }, { label: "Services", href: "/all-services" }, { label: "All Services" }],
  titleLead: "Everything your cross-border supply chain needs,",
  titleTail: "under ",
  highlight: "one partner",
  /** Two lines as in Figma (break after "doorstep,"). */
  intro: ["Six services, one operator — from factory floor to doorstep,", "with customs handled in-house."] as const,
  primary: { label: "Get a quote", href: "#" },
  secondary: { label: "Get an instant quote", href: "#" },
};

export type GridIntro = { heading: readonly [string, string, string]; body: string; icons?: string[]; headingWidth: number };

export const intro: GridIntro = {
  heading: ["Our ", "end-to-end", " solutions"],
  headingWidth: 386,
  body: "Every stage, from origin pickup to returns, works on its own. Plug the one gap slowing you down, add more as you scale. Or hand over the full stack and it runs as one chain.",
  // Decoration only (default; confirm with user whether they should filter the grid).
  icons: ["files", "container", "app-window", "package"].map((n) => `${A}/icons/${n}.svg`),
};

export type ServiceCard = { title: string; body: string; image: string; href: string };

export const services: ServiceCard[] = [
  { title: "Freight forwarding", body: "Air and ocean freight across 80+ international trade corridors, under one contract and one account team.", image: `${A}/cards/freight.png`, href: "#" },
  { title: "Customs & compliance", body: "In-house customs clearance: classification and certification handled across 15+ regulatory frameworks before your cargo lands.", image: `${A}/cards/customs.png`, href: "#" },
  { title: "Warehousing", body: "Bonded and domestic warehousing with up to 99.5% inventory accuracy, scaling with your demand.", image: `${A}/cards/warehousing.png`, href: "#" },
  { title: "Value-add centres", body: "Labelling, kitting, QC and repacking, so one inventory batch is market-ready for every sales channel.", image: `${A}/cards/value-add.png`, href: "#" },
  { title: "Quality & assembling", body: "Inspection and assembly at origin, with photo and video proof for every batch before it ships.", image: `${A}/cards/quality.png`, href: "#" },
  { title: "Last-mile transportation", body: "97% on-time delivery across metro cities and remote pin codes, with live tracking for your customers.", image: `${A}/cards/last-mile.png`, href: "#" },
];

export type Segment = {
  key: "d2c" | "msme" | "enterprise";
  ghost: string;
  title: string;
  body: string;
  tags: string[];
  href: string;
  image: string;
  /** Which side the photo sits on (alternates). */
  imageSide: "left" | "right";
};

export const segments: Segment[] = [
  { key: "d2c", ghost: "D2C", title: "For D2C brands", body: "From your supplier's factory to your customer's door, and back again for returns. Small lots and channel-ready prep, handled by one team.", tags: ["Small lots", "Fast cycles", "Returns"], href: "/solutions/d2c-brands", image: `${A}/stack/d2c.png`, imageSide: "right" },
  { key: "msme", ghost: "MSME", title: "For MSMEs", body: "Your first cross-border shipment, without learning it the hard way. One named team handles documents, customs and routing, in or out of India.", tags: ["Compliance", "Working capital", "Imports & Exports"], href: "/solutions/msme", image: `${A}/stack/msme.png`, imageSide: "left" },
  { key: "enterprise", ghost: "ENTERPRISE", title: "For Enterprise", body: "One operator across freight, customs, value-add and last-mile. One SLA, one invoice, and every shipment visible on one dashboard.", tags: ["SLA-backed", "Multi-lane", "One Dashboard"], href: "/solutions/enterprise", image: `${A}/stack/enterprise.png`, imageSide: "right" },
];

export type StackHeading = { heading: readonly [string, string]; subtitle?: string };
export const stack: StackHeading = { heading: ["Built for how you ", "ship"] };

export const tools = {
  heading: "Tools you can explore lorem ipsum lorem ipsum", // TODO placeholder heading (as in Figma)
  items: [
    { icon: "₹", title: "Rate calculator", url: "hexalog.in/get-quote", href: "https://hexalog.in/get-quote" },
    { icon: "▦", title: "Hexalog OMS", url: "oms.hexalog.in", href: "https://oms.hexalog.in" },
    { icon: "◎", title: "Track shipment", url: "hexalog.in/track-shipment", href: "https://hexalog.in/track-shipment" },
  ],
};

export type Founder = { name: string; role: string; photo: string };

/** Vineet Malik leads on the Services page (Utkarsh Tripathi leads on All solutions). */
export const founders = {
  heading: ["Hear from our ", "founders"] as readonly [string, string],
  /** Lead founder's quote (TODO placeholder: About-page quote, attribution pending). */
  quote: "Every brand we move is building something bigger than a shipment. Our job is to keep them focused on their next market, not their last consignment.",
  intro: "Perspective on the China–India corridor, trade policy and what’s actually changing on the ground.",
  people: [
    { name: "Vineet Malik", role: "CCO", photo: `${A}/founders/vineet.png` },
    { name: "Dibyanshu Tripathi", role: "CEO", photo: `${A}/founders/dibyanshu.png` },
    { name: "Utkarsh Tripathi", role: "COO", photo: `${A}/founders/utkarsh.png` },
    { name: "Shobhit Singh", role: "CPTO", photo: `${A}/founders/shobhit.png` },
  ] as Founder[],
};

export const FAQ_PLACEHOLDER = "Answer coming soon. Reach out to customer.support@hexalog.in and we'll get back to you quickly.";

/** Questions as in Figma; only the first answer exists yet (rest TODO placeholder). */
export const faqs = [
  {
    question: "Why inspect products at origin instead of after they arrive in India?",
    answer:
      "Inspecting products at origin helps identify defects before shipment, reducing the cost of rework, reverse logistics, customs handling, and importing products that do not meet your quality standards.",
  },
  ...[
    "How is this different from your Value-Add Centre?",
    "What happens if products fail inspection?",
    "Can inspections be customized to our quality standards?",
    "How can we verify the inspection results?",
  ].map((question) => ({ question, answer: FAQ_PLACEHOLDER, placeholder: true })),
];

export const blog = {
  heading: ["From the ", "Hexalog blog"] as const,
  cta: { label: "Explore more", href: "#" },
  posts: [
    {
      tag: "Featured",
      image: `${A}/blog/yourstory.jpg`,
      alt: "Dibyanshu Tripathi featured in YourStory: reliability is the product",
      text: "“I always say this, that the most important factor for the business is reliability; reliability is the product.” He explained that reliability depends on addressing three gaps.",
      href: "#",
    },
    {
      tag: "Featured",
      image: `${A}/blog/forbes-select-200.jpg`,
      alt: "Hexalog founders on the Forbes India D Globalist Select 200 stage",
      text: "Hexalog has been recognized among the Select 200 companies with global business potential by @forbesindia at @dglobalist 2025. It reflects the belief, resilience, and ambition that drive our journey every day.",
      href: "https://www.instagram.com/forbesindia/",
    },
    {
      tag: "Article",
      image: `${A}/blog/et-manufacturing.jpg`,
      alt: "ET Manufacturing article quoting Utkarsh Tripathi on inventory planning",
      text: "Manufacturers are shifting from a pure lean inventory model to one prioritising resilience.",
      href: "https://manufacturing.economictimes.indiatimes.com/news/industry/how-economic-uncertainty-is-changing-inventory-planning-and-supply-chain-strategies-for-manufacturers/131531461",
    },
  ],
};
