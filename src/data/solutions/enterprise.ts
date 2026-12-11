/**
 * Enterprise + MSME content. Source: Figma "Solutions / Enterprise | Hexalog — v3" (40000162:2130)
 * and "… / MSME … — v3" (40000162:4621). Figma truncates long text layers, so anything marked
 * TODO(copy) is a draft to replace with the final wording.
 */
import { brandLogos, chainStages, comparison as d2cComparison, finalCta, hero as d2cHero, oms, whyChoose as d2cWhy } from "./d2c";
import type { Metric, WayStep } from "./d2c";
import type { SolutionContent } from "./types";

const A = "/solutions";
const line = (n: 1 | 2 | 3) => `${A}/d2c/metric-line-${n}.svg`;

const LOGO_TITLE = "Powering cross-border growth for 200+ leading brands.";

/** Generic "without Hexalog" copy from hexalog.in (Figma's Without state for these pages wasn't read). */
const without = [
  { title: "Multiple freight forwarders", body: "New invoice, new contact, every shipment." },
  { title: "Separate warehouses", body: "Inventory split across multiple spaces." },
  { title: "Multiple last-mile partners", body: "Missed SLAs, patchy tracking, high RTOs." },
  { title: "Multiple customs brokers", body: "Stuck in someone else's customs queue." },
  { title: "External quality vendors", body: "Defects caught only after delivery." },
  { title: "Fragmented reverse logistics", body: "Returns shipped off-site, restocked weeks later." },
];
const icons = ["HeadphoneMic", "Shield", "Location", "Crane", "Warehouse", "ArrowRev"];
const buildComparison = (withCopy: { title: string; body: string }[]): SolutionContent["comparison"] => ({
  heading: d2cComparison.heading,
  cards: icons.map((icon, i) => ({ icon, with: withCopy[i], without: without[i] })),
});

const whyIcons = d2cWhy.cards.map((c) => c.icon);
// TODO(copy): Figma shows only the first ~50 characters of each line below.
const whyCards = (heading: string[]) => ({
  heading: heading[0],
  highlight: heading[1],
  intro: "TODO(copy): The orchestration layer classifies, files and tracks every shipment.",
  cards: [
    { title: "Automated filing", body: "Prepare, review and submit all customs paperwork digitally.", icon: whyIcons[0] },
    { title: "Smart duty calculation", body: "AI assists correct classification and precise duty calculation.", icon: whyIcons[1] },
    { title: "Real-time tracking", body: "Know exactly when a shipment is moving, with no chasing.", icon: whyIcons[2] },
    { title: "Smart compliance", body: "Built-in validation catches the errors that cause delays.", icon: whyIcons[3] },
  ],
});

// TODO(copy): bodies are drafts — Figma truncates them.
const waySteps: WayStep[] = [
  { num: "01", title: "Upstream HSN classification", duration: "__ days", body: "A licensed classifier assigns and validates the HS code for every SKU before shipment." },
  { num: "02", title: "In-house regulatory desk", duration: "__ days", body: "BIS, FSSAI, MRP and country-of-origin labelling are checked in-house, not handed off." },
  { num: "03", title: "Automated filing engine", duration: "__ days", body: "Documents are generated, cross-checked and filed straight from the data you already hold." },
  { num: "04", title: "Audit-ready archive", duration: "Ongoing", body: "Every declaration, certificate and SKU mapping is stored and ready for any audit." },
];

const PROOF_PLACEHOLDER = { name: "Name needed", role: "", placeholder: true as const, quote: "Testimonial coming soon." };
const proofItems = (brands: string[]) => brands.map((brand) => ({ brand, ...PROOF_PLACEHOLDER }));

const customsFaqs = [
  "We already have a customs broker. Why should we switch to Hexalog?",
  "Who handles product classification and regulatory compliance?",
  "What happens if customs regulations change while my shipment is in transit?",
  "How can we access customs records for audits or internal reviews?",
  "Do I need to use Hexalog's freight services to use your customs compliance services?",
].map((question) => ({
  question,
  answer: "Answer coming soon. Our team is finalising this response — in the meantime, reach out to customer.support@hexalog.in and we'll get back to you quickly.",
  placeholder: true,
}));

const metricsEnt: Metric[] = [
  { value: "15", unit: "+", unitPos: "sup", unitSize: "lg", label: "On-time in full", caption: "OTIF, every lane", line: line(1) },
  { value: "100", unit: "%", unitPos: "sup", unitSize: "sm", label: "Customs clearance", caption: "Median time", line: line(2) },
  { value: "15", unit: "+", unitPos: "sup", unitSize: "lg", label: "Active trade lanes", caption: "On one contract", line: line(3) },
  { value: "15", unit: "%", unitPos: "sup", unitSize: "sm", label: "Carrier & agent network", caption: "Air, sea and road", line: line(3) },
];
const metricsMsme: Metric[] = [
  { value: "10", unit: "+", unitPos: "sup", unitSize: "lg", label: "First call to first shipment", caption: "Typical onboarding", line: line(1) },
  { value: "15", unit: "+", unitPos: "sup", unitSize: "lg", label: "Cleared without a query", caption: "Documents right first time", line: line(2) },
  { value: "15", unit: "+", unitPos: "sup", unitSize: "lg", label: "Response time on a query", caption: "Median", line: line(3) },
  { value: "15", unit: "+", unitPos: "sup", unitSize: "lg", label: "Markets served", caption: "In and out of India", line: line(3) },
];

// Figma's chain for these pages shows Warehousing "Bonded & domestic", Last mile "29,000 pincodes".
const chain = chainStages.map((s) =>
  s.label === "Warehousing" ? { ...s, sub: "Bonded & domestic" } : s.label === "Last mile" ? { ...s, sub: "29,000 pincodes" } : s,
);

export const enterpriseContent: SolutionContent = {
  slug: "enterprise",
  name: "Enterprise",
  hero: {
    ...d2cHero,
    breadcrumb: "Enterprise",
    titleLines: ["Your China–India supply chain,", "run end to end by"],
    highlight: "one operator.",
    // TODO(copy): Figma's intro layer is truncated.
    intro: "One contract, one SLA and one accountable team across freight, customs, warehousing and last mile — for enterprise shippers moving volume between China and India.",
  },
  logoRailTitle: LOGO_TITLE,
  brandLogos,
  metrics: metricsEnt,
  comparison: buildComparison([
    { title: "One operator, one contract", body: "One SLA and one monthly invoice." },
    { title: "Landed cost, locked", body: "Quoted and locked before dispatch." },
    { title: "One tracking thread", body: "Origin pickup to doorstep, in your OMS." },
    { title: "80 lanes already live", body: "New lanes on the same contract." },
    { title: "One accountable owner", body: "One owner against one SLA." },
    { title: "Returns restocked", body: "Processed on the same floor." },
  ]),
  chainStages: chain,
  whyChoose: whyCards(["Why enterprise teams ", "choose Hexalog"]),
  oms,
  waySteps,
  testimonials: { heading: ["What ", "enterprise teams", " say after a year on the network"], items: proofItems(["Enterprise brand 1", "Enterprise brand 2", "Enterprise brand 3"]) },
  faqs: customsFaqs,
  explore: {
    heading: ["Not an enterprise shipper? Explore other", "solutions"],
    cards: [
      { title: "D2C brands", body: "Small lots, fast cycles", href: "/solutions/d2c-brands" },
      { title: "MSME", body: "Your first cross-border shipment", href: "/solutions/msme" },
    ],
  },
  finalCta,
};

export const msmeContent: SolutionContent = {
  slug: "msme",
  name: "MSME",
  hero: {
    ...d2cHero,
    breadcrumb: "MSME",
    titleLines: ["Your first cross-border shipment,", "without learning it"],
    highlight: "the hard way.",
    // TODO(copy): Figma's intro layer is truncated.
    intro: "A named person, plain-language answers and a document checklist before you commit — so your first shipment, and the next market after it, go right.",
  },
  logoRailTitle: LOGO_TITLE,
  brandLogos,
  metrics: metricsMsme,
  comparison: buildComparison([
    { title: "One named person", body: "Answers in plain language." },
    { title: "In-house customs", body: "Status has a real answer." },
    { title: "Documents before you commit", body: "A checklist for your goods." },
    { title: "Small consignments welcome", body: "Handled as normal business — to confirm." },
    { title: "Same team, next market", body: "Shipment two, and the market after." },
    { title: "Landed cost, held", body: "Quoted up front, no surprises." },
  ]),
  chainStages: chain,
  whyChoose: whyCards(["Why MSMEs ", "choose Hexalog"]),
  oms,
  waySteps,
  testimonials: { heading: ["Here’s what ", "MSME shippers", " have to say"], items: proofItems(["MSME brand 1", "MSME brand 2", "MSME brand 3"]) },
  faqs: customsFaqs,
  explore: {
    heading: ["Not an MSME? Explore other", "solutions"],
    cards: [
      { title: "D2C brands", body: "Small lots, fast cycles", href: "/solutions/d2c-brands" },
      { title: "Enterprise", body: "End to end, one operator", href: "/solutions/enterprise" },
    ],
  },
  finalCta,
};
