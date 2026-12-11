"use client";

import { useEffect, useState } from "react";

type Item = { id: string; label: string; sub: boolean };

/** Sticky left rail: "On this page" (highlights the section in view) + share buttons. */
export function ArticleRail({ items, title }: { items: Item[]; title: string }) {
  const [active, setActive] = useState(items[0]?.id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);

  const enc = encodeURIComponent;
  // Built on click so the current page URL is used (no state needed).
  const shares: { label: string; make: (u: string) => string }[] = [
    { label: "LinkedIn", make: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}` },
    { label: "WhatsApp", make: (u) => `https://wa.me/?text=${enc(`${title} ${u}`)}` },
    { label: "X", make: (u) => `https://x.com/intent/post?url=${enc(u)}&text=${enc(title)}` },
  ];
  const pill = "inline-flex h-[33px] items-center gap-1 rounded-lg border border-[#d9d6f2] bg-white px-3.5 text-[13px] font-medium text-purple-cta transition-colors hover:bg-lavender";

  return (
    <aside className="lg:sticky lg:top-28 lg:self-start">
      <nav aria-label="On this page" className="max-lg:hidden">
        <p className="text-[14px] font-medium text-deep-purple">On this page</p>
        <ul className="mt-3 border-l border-[#e3dff7]">
          {items.map((i) => (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                aria-current={active === i.id ? "location" : undefined}
                className={`-ml-px block border-l-2 py-2 text-[14px] leading-[1.2] transition-colors ${i.sub ? "pl-8" : "pl-4"} ${
                  active === i.id ? "border-purple-cta font-medium text-deep-purple" : "border-transparent text-muted hover:text-deep-purple"
                }`}
              >
                {i.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="my-7 h-px bg-[#e3dff7]" />
      </nav>
      <p className="text-[14px] font-medium text-deep-purple">Share this article</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {shares.map((s) => (
          <a key={s.label} href="#" target="_blank" rel="noopener noreferrer" className={pill} onClick={(e) => (e.currentTarget.href = s.make(window.location.href))}>
            {s.label}
          </a>
        ))}
        <button
          type="button"
          className={pill}
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
        >
          🔗 {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </aside>
  );
}
