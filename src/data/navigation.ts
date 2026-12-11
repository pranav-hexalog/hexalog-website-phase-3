export type NavLink = { label: string; href: string };

export type NavItem =
  | { kind: "link"; label: string; href: string; external?: boolean }
  | { kind: "menu"; label: string; items: NavLink[] };

export const serviceLinks: NavLink[] = [
  { label: "Freight forwarding", href: "#" },
  { label: "Customs & compliance", href: "#" },
  { label: "Warehousing", href: "#" },
  { label: "Value-add center", href: "#" },
  { label: "Last-mile", href: "#" },
  { label: "Quality & assembling", href: "#" },
];

export const companyLinks: NavLink[] = [
  { label: "About", href: "#" },
  { label: "@Life of Hexanaut", href: "#" },
  { label: "Careers", href: "#" },
  { label: "Media & Press", href: "#" },
  { label: "Partner With Us", href: "#" },
  { label: "Contact us", href: "#" },
];

export const resourceLinks: NavLink[] = [
  { label: "FAQs", href: "/faq" },
  { label: "Glossary", href: "/glossary" },
  { label: "Blog", href: "/blog" },
  { label: "Terms of Service", href: "#" },
  { label: "Pricing & Refunds", href: "#" },
  { label: "Privacy Policy", href: "#" },
];


export const solutionLinks: NavLink[] = [
  { label: "D2C brands", href: "/solutions/d2c-brands" },
  { label: "Enterprise", href: "/solutions/enterprise" },
  { label: "MSME", href: "/solutions/msme" },
];

export const primaryNav: NavItem[] = [
  { kind: "menu", label: "Services", items: [{ label: "All services", href: "/all-services" }, ...serviceLinks] },
  { kind: "menu", label: "Solutions", items: [{ label: "All solutions", href: "/all-solutions" }, ...solutionLinks] },
  { kind: "link", label: "Platform", href: "#" },
  { kind: "menu", label: "Resources", items: resourceLinks },
  { kind: "menu", label: "Company", items: companyLinks },
  { kind: "link", label: "Track", href: "#", external: true },
];

export const legalEntities = [
  { name: "HEXALOG TECHNOLOGIES PVT LIMITED", cin: "U62099DL2024PTC437894" },
  { name: "HEXALOG GLOBAL SUPPLY CHAINS PVT LIMITED", cin: "U63030DL2022PTC407362" },
  { name: "HEXALOG LOGISTICS INDIA PVT LIMITED", cin: "U52219DL2023PTC422192" },
];

export const corporateOffice =
  "AIHP Cyber Greens, 2nd floor, Plot number 490, 491, Udyog Vihar Phase III, Udyog Vihar III, Udyog Vihar, Sector 20, Gurugram, Haryana 122016";

export const contact = {
  phone: "+91 1800-313-5991",
  email: "customer.support@hexalog.in",
};

export const socialLinks = [
  { label: "YouTube", href: "#", icon: "/images/icons/social-youtube.svg", size: 18 },
  { label: "LinkedIn", href: "#", icon: "/images/icons/social-linkedin.svg", size: 14 },
  { label: "Instagram", href: "#", icon: "/images/icons/social-instagram.svg", size: 14 },
  { label: "Twitter", href: "#", icon: "/images/icons/social-x.svg", size: 10 },
];
