import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleRail } from "@/components/blog/ArticleRail";
import { CorridorBrief } from "@/components/blog/CorridorBrief";
import { GhostButton } from "@/components/ui/GhostButton";
import { NotchedButton } from "@/components/ui/NotchedButton";
import { articles, getArticle, tocLabels, type Block } from "@/data/articles";
import { brief } from "@/data/blog";

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = getArticle((await params).slug);
  return a ? { title: a.title, description: a.summary[0] } : {};
}

const h2 = "scroll-mt-28 font-display text-[24px] leading-[1.2] font-bold tracking-[-0.02em] text-deep-purple sm:text-[28px]";

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case "h2":
      return <h2 id={b.id} className={`${h2} pt-4 first:pt-0`}>{b.text}</h2>;
    case "h3":
      return <h3 id={b.id} className="scroll-mt-28 text-[20px] leading-[1.5] font-semibold text-deep-purple">{b.text}</h3>;
    case "p":
      return <p className="text-[17px] leading-[1.5] text-ink sm:text-[18px]">{b.text}</p>;
    case "table":
      return (
        <div className="overflow-x-auto rounded-xl border border-[#d9d6f2] bg-white">
          <table className="w-full min-w-[560px] text-left text-[14px]">
            <thead className="bg-lavender">
              <tr>{b.head.map((h) => <th key={h} scope="col" className="py-3.5 pr-4 pl-5 font-medium text-deep-purple">{h}</th>)}</tr>
            </thead>
            <tbody>
              {b.rows.map((r) => (
                <tr key={r[0]} className="border-t border-[#ebe8f6]">
                  <th scope="row" className="py-3.5 pr-4 pl-5 font-medium text-deep-purple">{r[0]}</th>
                  <td className="py-3.5 pr-4 pl-5 leading-[1.5] text-ink">{r[1]}</td>
                  <td className="py-3.5 pr-4 pl-5 leading-[1.5] text-ink">{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "callout":
      return (
        <figure className="flex flex-col gap-2.5 rounded-2xl bg-lavender px-8 py-7">
          <p className="font-display text-[40px] leading-[1.2] font-bold tracking-[-0.04em] text-purple-cta">{b.value}</p>
          <p className="max-w-[640px] text-[18px] leading-[1.5] text-deep-purple">{b.text}</p>
          <figcaption className="text-[12px] text-muted">{b.source}</figcaption>
        </figure>
      );
    case "diagram":
      // TODO: real diagram artwork.
      return (
        <div className="flex aspect-video items-center justify-center rounded-2xl border-[1.5px] border-dashed border-[#e7e7e7] bg-lavender p-6 text-center text-[18px] font-semibold text-purple-cta sm:text-[20px]">
          {b.label}
        </div>
      );
    case "cta":
      return (
        <aside className="flex flex-col gap-4 rounded-xl border-[0.5px] border-black/10 bg-white px-7 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[20px] leading-[1.5] font-semibold text-deep-purple">{b.title}</p>
            <p className="text-[16px] leading-[1.5] text-[#5a4a7d]">{b.body}</p>
          </div>
          <a href={b.href} className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-purple-cta px-5 py-3 text-[14px] font-medium text-white transition-colors hover:bg-deep-purple sm:self-auto">
            {b.label}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/blog/icons/arrow-right-white.svg" alt="" aria-hidden className="size-5" />
          </a>
        </aside>
      );
  }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  const toc = a.body.flatMap((b) => (b.type === "h2" || b.type === "h3" ? [{ id: b.id, label: tocLabels[b.id] ?? b.text, sub: b.type === "h3" }] : []));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    datePublished: a.published,
    dateModified: a.updated,
    image: a.image,
    publisher: { "@type": "Organization", name: "Hexalog" },
  };
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
    { label: a.topic, href: "/blog" },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section id="top" className="bg-lavender px-5 pt-14 pb-16 lg:pt-[84px] lg:pb-[72px]">
        <div className="mx-auto max-w-[1200px]">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-[13px] leading-[15.6px] font-medium">
              {crumbs.map((c) => (
                <li key={c.label} className="flex items-center gap-2">
                  <Link href={c.href} className="text-muted transition-colors hover:text-deep-purple">{c.label}</Link>
                  <span aria-hidden className="text-deep-purple/35">/</span>
                </li>
              ))}
              <li aria-current="page" className="text-deep-purple">{a.crumb}</li>
            </ol>
          </nav>
          <h1 className="text-display mt-6 max-w-[900px] text-deep-purple">{a.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <div className="flex items-center gap-3">
              <span aria-hidden className="size-11 rounded-full bg-[#ddd3fb]" />
              <div>
                <p className="text-[14px] font-medium text-deep-purple">{a.author.name}</p>
                <p className="text-[12px] text-muted">{a.author.role}</p>
              </div>
            </div>
            <span aria-hidden className="h-7 w-px bg-[#d9d6f2] max-sm:hidden" />
            <dl className="flex gap-6">
              {[
                ["Published", a.published],
                ["Updated", a.updated],
                ["Read time", a.readTime],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col-reverse">
                  <dd className="text-[14px] font-medium text-deep-purple">{v}</dd>
                  <dt className="text-[12px] text-muted">{k}</dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mt-10 aspect-video overflow-hidden lg:mt-16">
            <Image src={a.image} alt="" fill preload sizes="(min-width: 1240px) 1200px, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Summary (answer block) */}
      <section aria-labelledby="summary-heading" className="bg-white px-5 pt-16">
        <div className="mx-auto max-w-[1200px] rounded-2xl border border-[#d9d6f2] bg-white px-6 py-8 sm:px-9">
          <h2 id="summary-heading" className="font-display text-[24px] leading-[1.25] font-bold tracking-[-0.02em] text-deep-purple">In short</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {a.summary.map((s) => (
              <li key={s} className="flex gap-3.5 text-[18px] leading-[1.5] text-ink">
                <span aria-hidden className="mt-[10px] size-2 shrink-0 rounded-full bg-purple-cta" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Reading experience */}
      <div className="bg-white px-5 pt-[72px] pb-24">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[280px_720px] lg:justify-between">
          <ArticleRail items={toc} title={a.title} />
          <article className="flex flex-col gap-6">
            {a.body.map((b, i) => <BlockView key={i} b={b} />)}
            <a href="#top" className="self-end rounded-lg border border-[#d9d6f2] px-3.5 py-2 text-[13px] font-medium text-purple-cta transition-colors hover:bg-lavender">↑ Back to top</a>
          </article>
        </div>
      </div>

      {/* Still stuck CTA (replaces comments) */}
      <section aria-labelledby="stuck-heading" className="bg-white px-5">
        <div className="relative mx-auto flex max-w-[1200px] flex-col items-center gap-11 overflow-hidden rounded-3xl border border-black/10 bg-lavender px-6 py-16 text-center lg:h-[378px] lg:justify-center lg:py-0">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <Image src="/solutions/d2c/clouds-hero.png" alt="" width={3000} height={1688} sizes="1450px" className="absolute top-[-61.77%] left-0 h-[215.99%] w-[120.92%] max-w-none" />
          </div>
          <div className="relative flex flex-col items-center gap-4">
            <h2 id="stuck-heading" className="font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-purple-cta sm:text-[40px]">Still stuck on documentation?</h2>
            <p className="max-w-[554px] text-[18px] leading-[1.5] text-purple-cta">Send us your lane and product. Our customs team will tell you exactly which papers apply.</p>
          </div>
          <div className="relative flex flex-wrap justify-center gap-6">
            <NotchedButton href="https://hexalog.in/get-quote" variant="nav">Get a rate</NotchedButton>
            <GhostButton href="#" icon="/images/icons/phone.svg" className="bg-white/80">Talk to our team</GhostButton>
          </div>
        </div>
      </section>

      {/* Related articles */}
      <section aria-labelledby="related-heading" className="bg-white px-5 py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px]">
          <div className="text-center">
            <h2 id="related-heading" className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">Related articles</h2>
            <p className="mt-2 text-[18px] text-ink">More on {a.topic.toLowerCase()}.</p>
          </div>
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {a.related.map((r) => (
              <li key={r.title}>
                <Link href={r.href} className="group flex h-full flex-col overflow-hidden rounded-2xl border-[0.5px] border-black/10 bg-white transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgb(38_18_77/0.25)] motion-reduce:hover:translate-y-0">
                  <span className="relative block h-[216px] overflow-hidden">
                    <Image src={r.image} alt="" fill sizes="384px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  </span>
                  <span className="flex flex-col items-start gap-3 p-6">
                    <span className="rounded-full border-[0.5px] border-black/10 bg-[#f5f5ff] px-2.5 py-1 text-[12px] font-medium text-purple-cta">{r.tag}</span>
                    <span className="text-[20px] leading-[1.5] font-semibold text-deep-purple">{r.title}</span>
                    <span className="text-[12px] text-muted">{r.meta}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CorridorBrief brief={brief} />
    </>
  );
}
