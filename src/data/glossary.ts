import { slugify } from "@/lib/slug";

export const glossaryTopics = [
  "Customs",
  "Duty & tax",
  "Documentation",
  "Freight",
  "Charges",
  "Insurance",
  "Warehousing",
] as const;

export type GlossaryTopic = (typeof glossaryTopics)[number];

export type GlossaryTerm = {
  id: string;
  title: string;
  topic: GlossaryTopic;
  /** Name used in the "What is …?" heading. Defaults to the title. */
  shortName?: string;
  /** "What is …?" — the direct answer. */
  definition: string;
  /** "How does it work in practice?" */
  inPractice?: string;
  /** "When does it come up on a China–India shipment?" */
  chinaIndia?: string;
  relatedTerms?: string[];
  usageLink?: { label: string; href: string };
  /** True while the definition is still placeholder copy. */
  placeholder?: boolean;
};

type RawTerm = Omit<GlossaryTerm, "id" | "definition" | "placeholder"> & {
  definition?: string;
};

const raw: RawTerm[] = [
  {
    title: "AD Code — Authorized Dealer Code",
    shortName: "authorized dealer code",
    topic: "Customs",
    definition:
      "A mandatory 14-digit numerical code issued by an Authorized Dealer (AD) bank to registered importers and exporters, authorized by the Reserve Bank of India (RBI) to handle foreign exchange transactions.",
    inPractice:
      "Exporters and importers must register their AD Code at every specific EDI port (ICD, ocean port, or airport) in the ICEGATE system before shipping to enable shipping bill generation, customs duty drawbacks, export incentive claims, and bank realization processing.",
    // TODO: copy still placeholder in Figma.
    chinaIndia: "Lorem Ipum Lorem Ipsum Lorem Ipsum Lorem Ipsum",
    relatedTerms: ["IEC", "Shipping Bill", "Bill of Entry"],
    usageLink: { label: "See how it is used →", href: "#" },
  },
  { title: "AEO — Authorized Economic Operator", topic: "Customs" },
  { title: "Advance Authorization Scheme", topic: "Duty & tax" },
  { title: "Air Waybill (AWB)", topic: "Documentation" },
  { title: "Airline Terminal Fee", topic: "Charges" },
  { title: "All-Risk Coverage", topic: "Insurance" },
  { title: "Anti-dumping Duties (AD)", topic: "Duty & tax" },
  { title: "Automated Export System (AES)", topic: "Customs" },
  { title: "Automated Manifest System (AMS)", topic: "Customs" },
  { title: "B2B Fulfillment", topic: "Warehousing" },
  { title: "BAF — Bunker Adjustment Factor", topic: "Charges" },
  { title: "BCD — Basic Customs Duty", topic: "Duty & tax" },
  { title: "Bill of Entry (BOE)", topic: "Documentation" },
  { title: "Bill of Lading (BOL or B/L)", topic: "Documentation" },
  { title: "Blank Sailing", topic: "Freight" },
  { title: "Blind Shipment", topic: "Freight" },
  { title: "Bobtail Fee", topic: "Charges" },
  { title: "Bonded Goods", topic: "Customs" },
  { title: "Bonded Warehouse", topic: "Warehousing" },
  { title: "Break Bulk Cargo", topic: "Freight" },
  { title: "Bulk Cargo", topic: "Freight" },
  { title: "CBIC — Central Board of Indirect Taxes and Customs", topic: "Customs" },
  { title: "CBM — Cubic Meter", topic: "Freight" },
  { title: "CFS — Container Freight Station", topic: "Freight" },
  { title: "CFS (Container Freight Station) Cut-off", topic: "Freight" },
  { title: "CFS (Container Freight Station) Fee", topic: "Charges" },
  { title: "CSB-IV and CSB-V — Courier Shipping Bills", topic: "Documentation" },
  { title: "CTPAT — Customs Trade Partnership Against Terrorism", topic: "Customs" },
  { title: "CY (Container Yard) Cutoff", topic: "Freight" },
  { title: "Carbon Tax Surcharge", topic: "Charges" },
  { title: "Cargo Insurance", topic: "Insurance" },
  { title: "Cargo Insurance Coverage Limits", topic: "Insurance" },
  { title: "Cargo Owners Liability Coverage", topic: "Insurance" },
  { title: "Cargo Ready Date (CRD)", topic: "Freight" },
  { title: "Carrier", topic: "Freight" },
  { title: "Cartage", topic: "Freight" },
  { title: "Chargeable Weight", topic: "Freight" },
  { title: "Chassis", topic: "Freight" },
  { title: "Chassis Fee", topic: "Charges" },
  { title: "Chassis Pool", topic: "Freight" },
  { title: "Chassis Split", topic: "Charges" },
  { title: "Chinese New Year (CNY)", topic: "Freight" },
  { title: "Clean Truck Fee", topic: "Charges" },
  { title: "Closed Area", topic: "Warehousing" },
  { title: "Co-Loader", topic: "Freight" },
  { title: "Commerce Control List (CCL)", topic: "Customs" },
  { title: "Commercial Invoice", topic: "Documentation" },
  { title: "Common Carrier", topic: "Freight" },
  { title: "Compliance Assessment", topic: "Customs" },
  { title: "Concealed Damage Coverage", topic: "Insurance" },
  { title: "Consignee", topic: "Documentation" },
  { title: "Consolidation", topic: "Freight" },
  { title: "Container", topic: "Freight" },
  { title: "Container Facility Fee", topic: "Charges" },
  { title: "Container Yard (CY)", topic: "Freight" },
  { title: "Continuous Customs Bond", topic: "Customs" },
  { title: "Contract of Carriage", topic: "Documentation" },
  { title: "Control of Damaged Goods", topic: "Insurance" },
  { title: "Countervailing Duties", topic: "Duty & tax" },
  { title: "Country of Origin", topic: "Customs" },
  { title: "Country of Origin Marking", topic: "Customs" },
  { title: "Customs Bond", topic: "Customs" },
  { title: "Customs Broker", topic: "Customs" },
  { title: "Customs Brokerage", topic: "Customs" },
  { title: "Customs Business", topic: "Customs" },
  { title: "Customs Clearance", topic: "Customs" },
  { title: "Customs Entry", topic: "Customs" },
  { title: "Customs Exam", topic: "Customs" },
  { title: "Customs Exam Fee", topic: "Charges" },
  { title: "Customs Procedure Codes (CPC)", topic: "Customs" },
  { title: "Customs Valuation", topic: "Duty & tax" },
];

export const glossaryTerms: GlossaryTerm[] = raw.map(({ definition, ...term }) => ({
  ...term,
  id: slugify(term.title),
  definition:
    definition ??
    "Definition coming soon. We're writing a plain-English explanation of this term, with the India-specific rule that applies.",
  placeholder: !definition,
}));
