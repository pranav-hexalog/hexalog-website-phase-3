/**
 * Copy for /blog (Blog landing). Source: Figma "Blog Landing | Hexalog — v1" (40000561:25653).
 * Article links point to "#" until the article layout (40000561:26728) is built. TODO.
 */
const A = "/blog";

export const hero = {
  title: "China–India Trade Insights",
  intro:
    "Rate movements, customs rulings and import playbooks for the China–India corridor, written by the team that clears the cargo, not a content agency.",
};

export type LatestArticle = { meta: string; title: string; summary: string; image: string; href: string; placeholder?: boolean };

export const latest = {
  heading: "Latest articles",
  intro: "What the team clearing your cargo is writing about this week.",
  items: [
    {
      meta: "24 Nov 2026 · 8 min read",
      title: "What customs actually checks on a China–India import, and where cargo gets held.",
      summary: "A walk through the documents, classifications and declarations that decide whether your shipment clears in days or sits at the port.",
      image: `${A}/cards/latest-customs-checks.png`,
      href: "/blog/import-documents-china-india",
    },
    // TODO placeholder slides (only slide 1 is in Figma).
    { meta: "21 Nov 2026 · 6 min read", title: "New customs circular: what changes for electronics imports.", summary: "Placeholder summary — the real article copy is pending.", image: `${A}/cards/insight-policy.png`, href: "#", placeholder: true },
    { meta: "19 Nov 2026 · 5 min read", title: "Container rates on the China–India lanes: what moved this fortnight.", summary: "Placeholder summary — the real article copy is pending.", image: `${A}/cards/insight-rates.png`, href: "#", placeholder: true },
    { meta: "14 Nov 2026 · 4 min read", title: "CNY cut-offs: book by these dates to land before the shutdown.", summary: "Placeholder summary — the real article copy is pending.", image: `${A}/cards/insight-festive.png`, href: "#", placeholder: true },
  ] as LatestArticle[],
};

export const topics = ["All", "Customs & compliance", "China–India corridor", "Freight & rates", "Importing 101", "Exporting", "Warehousing", "Policy & tariffs"];

export type Insight = { tag: string; title: string; meta: string; image: string; topic: string; href: string };

export const insights = {
  heading: "Industry Insights",
  intro: "Rate moves, customs circulars, port status and festive cut-offs. Dated, because stale news is worse than none.",
  items: [
    { tag: "Rates", title: "Container rates on the China–India lanes: what moved this fortnight", meta: "24 Nov 2026 · 5 min", image: `${A}/cards/insight-rates.png`, topic: "Freight & rates", href: "#" },
    { tag: "Policy", title: "New customs circular: what changes for electronics imports", meta: "21 Nov 2026 · 4 min", image: `${A}/cards/insight-policy.png`, topic: "Policy & tariffs", href: "#" },
    { tag: "Ports", title: "Nhava Sheva berth congestion: where cargo is waiting", meta: "19 Nov 2026 · 6 min", image: `${A}/cards/latest-customs-checks.png`, topic: "China–India corridor", href: "#" },
    { tag: "Festive", title: "CNY cut-offs: book by these dates to land before the shutdown", meta: "14 Nov 2026 · 4 min", image: `${A}/cards/insight-festive.png`, topic: "Importing 101", href: "#" },
    { tag: "Compliance", title: "BIS certification notice: what importers need to re-check", meta: "10 Nov 2026 · 5 min", image: `${A}/cards/insight-compliance.png`, topic: "Customs & compliance", href: "#" },
    { tag: "Ports", title: "Port status: Shanghai and Ningbo gate-in this week", meta: "7 Nov 2026 · 3 min", image: `${A}/cards/insight-ports-2.png`, topic: "China–India corridor", href: "#" },
  ] as Insight[],
};

/** Cover object per type (Figma "Blog/Handbook Card"): Guide = book, Checklist = clipboard, Explainer = sheet, Calculator = tool. */
export type GuideKind = "Guide" | "Checklist" | "Explainer" | "Calculator";
export type Guide = { kind: GuideKind; coverTitle?: string; title: string; meta: string; topic: string; href: string };

export const handbook = {
  heading: "Handbook & Guides",
  intro: "Reference material for importers. No fluff, kept current.",
  items: [
    { kind: "Guide", coverTitle: "The China–India import guide", title: "The China–India import guide: from supplier to your warehouse", meta: "12 min read", topic: "Importing 101", href: "#" },
    { kind: "Checklist", title: "Pre-shipment checklist for first-time importers lorem", meta: "4 min read", topic: "Importing 101", href: "#" },
    { kind: "Explainer", title: "HS codes explained: how classification sets your duty", meta: "7 min read", topic: "Customs & compliance", href: "#" },
    { kind: "Calculator", title: "Landed cost calculator for China–India shipments", meta: "Tool", topic: "Freight & rates", href: "https://hexalog.in/get-quote" },
    { kind: "Guide", coverTitle: "Incoterms", title: "Incoterms for China–India shipments, in plain words", meta: "9 min read", topic: "China–India corridor", href: "#" },
    { kind: "Explainer", title: "LCL vs FCL: when consolidation pays", meta: "6 min read", topic: "Freight & rates", href: "#" },
  ] as Guide[],
};

export const popularTopics = [
  "China–India import", "Customs clearance", "HS codes", "BIS certification", "LCL consolidation", "IGST & duty",
  "Lead times", "Incoterms", "Freight rates", "Sourcing agents", "Bonded warehousing", "Shipping documents",
];

export const brief = {
  title: "Get the corridor brief.",
  body: "Rate movements, customs changes and port status for China–India, once a fortnight. No fluff.",
  socials: [
    { label: "X", href: "#" },
    { label: "LinkedIn", href: "#" },
    { label: "YouTube", href: "#" },
    { label: "Instagram", href: "#" },
    { label: "Facebook", href: "#" },
  ],
};
