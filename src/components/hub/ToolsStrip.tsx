import type { tools as ToolsData } from "@/data/services";

/** 03 — Tools: three link cards (rate calculator, OMS, tracking). */
export function ToolsStrip({ tools }: { tools: typeof ToolsData }) {
  return (
    <section aria-labelledby="tools-heading" className="bg-lavender px-5 py-16 lg:py-24">
      <div className="mx-auto max-w-[1200px]">
        <h2 id="tools-heading" className="text-center font-display text-[30px] leading-[1.2] font-bold tracking-[-0.04em] text-deep-purple sm:text-[40px]">
          {tools.heading}
        </h2>
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {tools.items.map((t) => (
            <li key={t.title}>
              <a
                href={t.href}
                target="_blank"
                rel="noopener"
                className="group flex items-center gap-4 rounded-2xl border border-line bg-white py-5 pr-6 pl-5 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgb(38_18_77/0.25)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-bright motion-reduce:hover:translate-y-0"
              >
                <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-lavender text-[22px] font-bold text-purple-cta">{t.icon}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[18px] leading-6 font-semibold text-deep-purple">{t.title}</span>
                  <span className="text-[14px] leading-[1.5] text-muted">{t.url}</span>
                </span>
                <span aria-hidden className="text-[20px] font-medium text-purple-cta transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
