/**
 * Blog articles. Layout source: Figma "Blog Article | Hexalog — v1" (40000561:27806).
 * Body is a list of CMS-style blocks. [Bracketed] values are Figma placeholders (TODO).
 */
export type Block =
  | { type: "h2"; id: string; text: string }
  | { type: "h3"; id: string; text: string }
  | { type: "p"; text: string }
  | { type: "table"; head: [string, string, string]; rows: [string, string, string][] }
  | { type: "callout"; value: string; text: string; source: string }
  | { type: "diagram"; label: string }
  | { type: "cta"; title: string; body: string; label: string; href: string };

export type Article = {
  slug: string;
  topic: string;
  crumb: string;
  title: string;
  author: { name: string; role: string };
  published: string;
  updated: string;
  readTime: string;
  image: string;
  summary: string[];
  body: Block[];
  related: { tag: string; title: string; meta: string; image: string; href: string }[];
};

export const articles: Article[] = [
  {
    slug: "import-documents-china-india",
    topic: "Customs & compliance",
    crumb: "Import documents",
    title: "What documents do you actually need to import from China into India?",
    author: { name: "[Author name]", role: "[Role] · [Credential, e.g. Licensed customs broker]" },
    published: "24 Nov 2026",
    updated: "28 Nov 2026",
    readTime: "8 min",
    image: "/blog/cards/latest-customs-checks.png",
    summary: [
      "You need six core documents: commercial invoice, packing list, bill of lading or airway bill, bill of entry, your IEC, and any product-specific certificate.",
      "The bill of entry is filed on ICEGATE before the cargo arrives. A wrong HS code or declared value here is the most common reason a shipment is held.",
      "BIS-listed electronics and CDSCO-regulated goods need their certificates before dispatch from China, not after the cargo lands.",
      "With papers in order, clearance usually takes [X] working days at the port of entry.",
    ],
    body: [
      { type: "h2", id: "short-answer", text: "What's the short answer?" },
      { type: "p", text: "Six documents. Your supplier sends the commercial invoice and packing list, the carrier issues the bill of lading, and your customs broker files the bill of entry before the ship docks. You hold the IEC, and some products also need a BIS or CDSCO certificate." },
      { type: "p", text: "Most delays are not missing paperwork. They are mismatches between documents, usually the HS code or the declared value, and they surface when customs assesses the bill of entry." },
      { type: "h2", id: "six-documents", text: "Which six documents are mandatory?" },
      { type: "p", text: "Every China–India import needs the first five. The sixth depends on what you are shipping." },
      {
        type: "table",
        head: ["Document", "Who provides it", "When you need it"],
        rows: [
          ["Commercial invoice", "Your supplier", "Every shipment"],
          ["Packing list", "Your supplier", "Every shipment"],
          ["Bill of lading / airway bill", "Carrier or forwarder", "Every shipment"],
          ["Bill of entry", "Customs broker, on ICEGATE", "Before the cargo arrives"],
          ["IEC", "You, via DGFT", "Once, before your first import"],
          ["BIS / CDSCO certificate", "Lab or regulator", "Only if your product is listed"],
        ],
      },
      { type: "h3", id: "bill-of-entry", text: "Bill of entry" },
      { type: "p", text: "The declaration customs actually assesses. It carries the HS code, value and duty, and it is filed on ICEGATE before arrival so assessment can start while the cargo is at sea." },
      { type: "h3", id: "commercial-invoice", text: "Commercial invoice" },
      { type: "p", text: "The value on this invoice is what duty is calculated on. If it does not match the packing list or the bill of entry, expect a query." },
      { type: "h2", id: "where-held", text: "Where do shipments get held?" },
      { type: "p", text: "Holds cluster in three places: classification, valuation and product compliance. The first two are queries on the bill of entry; the third is a missing certificate." },
      { type: "callout", value: "[XX]%", text: "of held consignments on this lane trace back to an HS-code or value query on the bill of entry.", source: "Source: Hexalog clearance data, [period]" },
      { type: "p", text: "Each hold adds port storage and demurrage, so the cost of a wrong code is usually far higher than the duty difference." },
      { type: "diagram", label: "Diagram: the three points where cargo gets held" },
      { type: "cta", title: "Shipping this lane already?", body: "Get a landed-cost rate for your China–India lane.", label: "Get a rate", href: "https://hexalog.in/get-quote" },
      { type: "h2", id: "bis-cdsco", text: "What about BIS and CDSCO products?" },
      { type: "p", text: "If your product is on the BIS compulsory list or regulated by CDSCO, the certificate has to exist before the goods leave China. Customs will not release listed goods while you apply." },
      { type: "h2", id: "worked-example", text: "What does a real shipment look like?" },
      { type: "p", text: "A 1×20ft container of consumer electronics from Shenzhen to Nhava Sheva: invoice and packing list agreed with the supplier, BIS certificate checked before booking, bill of entry filed four days before arrival, duty paid on assessment, out of charge the day after berthing." },
    ],
    // TODO: real related articles (Figma has placeholder titles).
    related: [
      { tag: "Compliance", title: "BIS certification notice: what importers need to re-check", meta: "10 Nov 2026 · 5 min", image: "/blog/cards/insight-compliance.png", href: "#" },
      { tag: "Policy", title: "New customs circular: what changes for electronics imports", meta: "21 Nov 2026 · 4 min", image: "/blog/cards/insight-policy.png", href: "#" },
      { tag: "Glossary", title: "Bill of entry, IEC, HS code: the terms in this article", meta: "Glossary", image: "/blog/cards/insight-rates.png", href: "/glossary" },
    ],
  },
];

/** TOC labels (Figma "On this page"); h3s are indented. */
export const tocLabels: Record<string, string> = {
  "short-answer": "The short answer",
  "six-documents": "Six mandatory documents",
  "bill-of-entry": "Bill of entry",
  "commercial-invoice": "Commercial invoice",
  "where-held": "Where shipments get held",
  "bis-cdsco": "BIS and CDSCO cases",
  "worked-example": "Worked example",
};

export const getArticle = (slug: string) => articles.find((a) => a.slug === slug);
