import Image from "next/image";
import { Highlight } from "@/components/solutions/Highlight";
import { NotchedButton } from "@/components/ui/NotchedButton";
import type { blog as BlogData } from "@/data/services";

/** "From the Hexalog blog": three press/article cards (middle one wider) + "Explore more". */
export function BlogCards({ blog }: { blog: typeof BlogData }) {
  return (
    <section aria-labelledby="blog-heading" className="bg-lavender px-5 py-16 lg:py-[120px]">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center">
        <h2 id="blog-heading" className="text-center font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">
          {blog.heading[0]}
          <Highlight>{blog.heading[1]}</Highlight>
        </h2>
        <ul className="mt-14 grid w-full gap-6 md:grid-cols-[312fr_444fr_312fr] lg:gap-10">
          {blog.posts.map((p) => (
            <li key={p.image}>
              <a
                href={p.href}
                target={p.href.startsWith("http") ? "_blank" : undefined}
                rel="noopener"
                className="group flex h-full flex-col gap-2.5 rounded-xl border border-black/20 bg-white p-5 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgb(38_18_77/0.25)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-bright motion-reduce:hover:translate-y-0"
              >
                <span className="self-start rounded-full bg-[#f1eaff] px-2.5 py-1 text-[11px] leading-[15px] text-deep-purple">{p.tag}</span>
                <span className="relative block h-[276px] overflow-hidden rounded-[10px] bg-[#d9d9d9]">
                  <Image src={p.image} alt={p.alt} fill sizes="(min-width: 768px) 420px, 100vw" className="object-cover object-top" />
                </span>
                <span className="line-clamp-2 text-[12px] leading-[1.35] font-medium text-purple-cta">{p.text}</span>
              </a>
            </li>
          ))}
        </ul>
        <NotchedButton href={blog.cta.href} className="mt-10">{blog.cta.label}</NotchedButton>
      </div>
    </section>
  );
}
