import Link from "next/link";

// Phase 3 index: every page built in this project, grouped for review.
// (The production home page lives on the main site.)
const GROUPS: { title: string; pages: { href: string; label: string; note: string }[] }[] = [
  {
    title: "Solutions",
    pages: [
      { href: "/solutions/d2c-brands", label: "D2C brands", note: "3D route map + Hexalog Way flight, testimonials" },
      { href: "/solutions/enterprise", label: "Enterprise", note: "Same template, enterprise copy" },
      { href: "/solutions/msme", label: "MSME", note: "Same template, MSME copy" },
    ],
  },
  {
    title: "Hub pages",
    pages: [
      { href: "/all-services", label: "All services", note: "Services grid, stacked cards, founders" },
      { href: "/all-solutions", label: "All solutions", note: "Stacked cards first, services grid, founders" },
    ],
  },
  {
    title: "Resources",
    pages: [
      { href: "/blog", label: "Blog", note: "Latest articles, insights, handbooks, newsletter" },
      { href: "/blog/import-documents-china-india", label: "Blog article", note: "Article layout (sample article)" },
      { href: "/faq", label: "FAQ", note: "Searchable questions" },
      { href: "/glossary", label: "Glossary", note: "Cross-border logistics terms" },
    ],
  },
];

export default function Home() {
  return (
    <section className="mx-auto flex w-full max-w-[1240px] flex-col gap-12 px-5 py-32">
      <div className="flex flex-col gap-3">
        <p className="text-eyebrow text-muted">Hexalog · Phase 3</p>
        <h1 className="text-display">All pages</h1>
      </div>
      {GROUPS.map((g) => (
        <div key={g.title} className="flex flex-col gap-4">
          <h2 className="font-display text-[24px] leading-[1.2] font-bold tracking-[-0.02em] text-deep-purple">{g.title}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.pages.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="flex h-full flex-col gap-1 rounded-lg border border-line bg-white px-4 py-3 transition-colors hover:border-purple-cta hover:bg-lavender focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-bright"
                >
                  <span className="text-[15px] font-semibold text-deep-purple">{p.label} →</span>
                  <span className="text-[13px] text-muted">{p.note}</span>
                  <span className="text-[12px] text-muted">{p.href}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
