import { slugify } from "@/lib/slug";

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  /** One contextual link shown under the answer. */
  link?: { label: string; href: string };
  /** True while the answer is still placeholder copy. */
  placeholder?: boolean;
};

export type FaqCategory = {
  id: string;
  label: string;
  items: FaqItem[];
};

const PLACEHOLDER_ANSWER =
  "Answer coming soon. Our team is finalising this response — in the meantime, reach out to customer.support@hexalog.in and we'll get back to you quickly.";

type RawItem = string | { question: string; answer: string; link?: FaqItem["link"] };

function category(label: string, items: RawItem[]): FaqCategory {
  return {
    id: slugify(label),
    label,
    items: items.map((item) => {
      if (typeof item === "string") {
        return { id: slugify(item), question: item, answer: PLACEHOLDER_ANSWER, placeholder: true };
      }
      return { id: slugify(item.question), ...item };
    }),
  };
}

const exploreServices = { label: "Explore our services →", href: "#" };

export const faqCategories: FaqCategory[] = [
  category("General", [
    {
      question: "What is Hexalog?",
      answer:
        "Hexalog is a cross-border logistics company that owns every step of an international shipment — freight, customs, warehousing, and value-added services — under one contract. It operates as a 4PL, not a single-leg forwarder, headquartered in India with an origin hub in Shenzhen, covering 80+ trade lanes across 20+ countries.",
      link: exploreServices,
    },
    {
      question: "How is Hexalog different from a freight forwarder or a 3PL?",
      answer:
        "A freight forwarder books one leg of the journey; a 3PL stores and moves goods only after they've landed. Hexalog owns the whole cross-border chain — including customs and value-added steps others outsource — on our own licence and hubs, so one partner is accountable for landed cost, transit time, and delivery.",
      link: exploreServices,
    },
    {
      question: "How do I export goods from India?",
      answer:
        "To export goods from India you need to: obtain an Importer Exporter Code (IEC) from the DGFT and register an AD Code with your bank at the port of export; file a Letter of Undertaking (LUT) so you can export without paying IGST upfront; prepare a commercial invoice and packing list; have a customs broker file a Shipping Bill (Bill of Export) on the ICEGATE portal; hand the cargo to your freight partner with the bill of lading or airway bill; and claim any export incentives such as RoDTEP or Duty Drawback. Hexalog can run this end to end — filing the Shipping Bill on its own customs licence, moving the freight, and delivering to the overseas customer.",
      link: exploreServices,
    },
    {
      question: "Which trade routes and countries does Hexalog cover?",
      answer:
        "Hexalog operates 80+ live trade lanes across 20+ countries, anchored in India, with its deepest corridors linking India to China and the Middle East. It also runs import and export lanes with the UK, Europe, the US, and the Gulf, adding new corridors as demand grows.",
      link: exploreServices,
    },
    {
      question: "How does Hexalog help D2C brands export from India?",
      answer:
        "Hexalog runs exports as a full-stack service, the mirror image of its import model: goods are consolidated and quality-checked at an origin Value-Added Centre in India, the export customs Shipping Bill is filed on Hexalog's own licence, freight is arranged by air or sea, and the goods are delivered — optionally duty-paid — to the overseas customer or a destination fulfilment hub. This lets Indian D2C brands and manufacturers sell abroad without stitching together separate exporters, customs brokers and overseas carriers.",
      link: exploreServices,
    },
    {
      question: "How do I get a shipping quote from Hexalog?",
      answer:
        "Request a quote at hexalog.in by sharing your origin, destination, goods type and volume, and preferred mode (air or sea). Because Hexalog manages customs and delivery too, quotes can be given on a landed-cost basis, including duty and last-mile delivery, so you see the full cost upfront.",
      link: { label: "Get a quote →", href: "#" },
    },
  ]),
  category("Our services", [
    "Do I have to take every service, or can I start with one?",
    "Is it really one contract and one invoice?",
    "How do the services hand off to each other?",
    "Can I see everything in one place?",
  ]),
  category("Shipping & freight", [
    "Does Hexalog provide air freight and ocean freight services under one account?",
    "How are freight forwarding charges calculated?",
    "Which international trade lanes does Hexalog cover?",
    "How does Hexalog ensure on-time freight delivery?",
    "Does Hexalog handle customs clearance and last-mile delivery?",
  ]),
  category("Warehouses", [
    "Can Hexalog scale warehousing as my business grows?",
    "Can I manage B2B and D2C fulfilment from the same inventory?",
    "Do you offer both bonded and domestic warehousing?",
    "How do I track my inventory across multiple warehouses?",
    "What inventory accuracy can I expect?",
  ]),
  category("Customs clearance", [
    "We already have a customs broker. Why should we switch to Hexalog?",
    "Who handles product classification and regulatory compliance?",
    "What happens if customs regulations change while my shipment is in transit?",
    "How can we access customs records for audits or internal reviews?",
    "Do I need to use Hexalog's freight services to use your customs compliance services?",
  ]),
  category("Value-added centres", [
    "How are Value-Added Centres different from warehousing?",
    "Why do products undergo quality inspection again after origin QC?",
    "Can you prepare products for multiple sales channels?",
    "Do you process returned products in the Value-Add Centre?",
    "What does 99.5% inventory accuracy mean?",
  ]),
  category("Last-mile delivery", [
    "How is last-mile delivery different from freight forwarding?",
    "Does Hexalog operate its own delivery fleet?",
    "What does the 97% on-time delivery rate represent?",
    "What delivery experience do my customers receive?",
    "How are returns and RTOs managed?",
  ]),
  category("QC & assembling", [
    "Why inspect products at origin instead of after they arrive in India?",
    "How is this different from your Value-Add Centre?",
    "What happens if products fail inspection?",
    "Can inspections be customized to our quality standards?",
    "How can we verify the inspection results?",
  ]),
];
