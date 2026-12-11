/**
 * Copy for /all-solutions. Source: Figma "All Solutions v1" (Work Area, node 40000343:12765).
 * Shares the service cards, tools, FAQ, blog and founders with All services (src/data/services.ts).
 */
import { founders as serviceFounders, segments as serviceSegments, type GridIntro, type HubHero, type Segment, type StackHeading } from "./services";

export const hero: HubHero = {
  crumbs: [{ label: "Home", href: "/" }, { label: "Solutions" }],
  titleLead: "Supply chain solutions built around how your business",
  titleTail: "",
  highlight: "ships.",
  intro: ["D2C, MSME or enterprise — each solution assembled from the same six services, run by", "one operator."],
  primary: { label: "Contact us", href: "#" },
  secondary: { label: "Get an instant quote", href: "#" },
};

export const stack: StackHeading = {
  heading: ["Our ", "solutions"],
  subtitle: "Same network, different operating model. Pick the one that matches your volume, cadence and control needs.",
};

const copy: Record<Segment["key"], Pick<Segment, "body" | "tags">> = {
  d2c: {
    body: "We move small, frequent lots from your suppliers, clear customs and make them channel-ready in India. Then we deliver to your customers' doors, with inspected returns back on the shelf.",
    tags: ["Weekly drops", "Marketplace-ready", "Returns that restock"],
  },
  msme: {
    body: "We quote your landed cost before you commit, settle HSN codes and certifications. Then we file your customs paperwork and stay with you, shipment by shipment.",
    tags: ["First Shipment", "Paperwork handled", "Landed cost upfront"],
  },
  enterprise: {
    body: "We manage freight, customs, warehousing and delivery under a single SLA and monthly invoice. Then every shipment and exception shows up in one dashboard, so when something slips, you know who's fixing it.",
    tags: ["One team", "Monthly invoicing", "Early exceptions"],
  },
};
export const segments: Segment[] = serviceSegments.map((s) => ({ ...s, ...copy[s.key] }));

export const intro: GridIntro = {
  heading: ["Every solution runs on the ", "same six services", ""],
  headingWidth: 470,
  body: "Pick a solution for how your business ships, or plug in just the service you need. Same network, same team.",
};

/** Utkarsh Tripathi leads on the Solutions page. */
export const founders = {
  ...serviceFounders,
  people: [...serviceFounders.people].sort((a, b) => (a.name === "Utkarsh Tripathi" ? -1 : b.name === "Utkarsh Tripathi" ? 1 : 0)),
};

export const closing = {
  titleLines: ["Not sure which", "solution fits?"] as [string, string],
  subtitle: ["Tell us how you ship and where you’re shipping from.", "We’ll map it to the right solution and the services behind it."] as [string, string],
  primary: { label: "Contact us", href: "#" },
  secondary: { label: "Get an instant quote", href: "#" },
};
