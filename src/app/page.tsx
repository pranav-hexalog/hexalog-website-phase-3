import Link from "next/link";

// Phase 3 only covers the Resources pages; the home page lives in the main site.
export default function Home() {
  return (
    <section className="mx-auto flex w-full max-w-[1240px] flex-col gap-6 px-5 py-32">
      <p className="text-eyebrow text-muted">Hexalog · Phase 3</p>
      <h1 className="text-display">Resources</h1>
      <ul className="flex flex-wrap gap-3">
        {[
          { href: "/faq", label: "Frequently Asked Questions" },
          { href: "/glossary", label: "Cross-border Logistics Glossary" },
        ].map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="block rounded-lg border border-line bg-white px-4 py-3 text-[14px] font-medium text-deep-purple transition-colors hover:border-purple-cta hover:bg-lavender"
            >
              {p.label} →
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
