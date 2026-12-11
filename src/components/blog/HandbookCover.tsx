/* eslint-disable @next/next/no-img-element */
import type { GuideKind } from "@/data/blog";

const bg: Record<GuideKind, string> = { Guide: "bg-lavender", Checklist: "bg-[#fff6cf]", Explainer: "bg-[#e9e3ff]", Calculator: "bg-lavender" };
const shadow = "shadow-[0_12px_24px_-4px_rgb(38_18_77/0.22)]";

/** Drawn cover object per Handbook card type (Figma "Blog/Handbook Card", 282 × 260, centred). */
export function HandbookCover({ kind, title }: { kind: GuideKind; title?: string }) {
  return (
    <div aria-hidden className={`relative h-[260px] overflow-hidden ${bg[kind]}`}>
      <div className="absolute top-0 left-1/2 h-[260px] w-[282px] -translate-x-1/2 transition-transform duration-500 group-hover:-translate-y-1.5 motion-reduce:transition-none">
        {kind === "Guide" && (
          <>
            <div className="absolute top-[42px] left-[80px] h-[186px] w-[138px] rounded-[2px_8px_8px_2px] border-[1.5px] border-[#cfc9ee] bg-white" />
            <div className={`absolute top-[34px] left-[70px] h-[188px] w-[140px] rounded-[3px_8px_8px_3px] bg-purple-cta ${shadow}`} />
            <div className="absolute top-[34px] left-[70px] h-[188px] w-[14px] rounded-l-[3px] bg-deep-purple" />
            <div className="absolute top-[34px] left-[84px] h-[188px] w-[2px] bg-white" />
            <p className="absolute top-[58px] left-[98px] w-[100px] text-[14px] font-semibold text-white">{title}</p>
            <div className="absolute top-[148px] left-[98px] h-1 w-[100px] rounded-sm bg-accent-yellow" />
            <img src="/blog/icons/hexalog-mark.svg" alt="" className="absolute top-[182px] left-[98px] size-[22px]" />
            <p className="absolute top-[189px] left-[126px] text-[9px] font-medium tracking-[0.12em] text-white">HANDBOOK</p>
          </>
        )}
        {kind === "Checklist" && (
          <>
            <div className={`absolute top-[36px] left-[66px] h-[196px] w-[150px] rounded-xl bg-deep-purple ${shadow}`} />
            <div className="absolute top-[56px] left-[78px] h-[166px] w-[126px] rounded-md bg-white" />
            <div className="absolute top-[28px] left-[113px] h-[18px] w-[56px] rounded-md bg-accent-yellow" />
            <div className="absolute top-[33px] left-[133px] h-1.5 w-4 rounded-[3px] bg-deep-purple" />
            {[78, 112, 146, 180].map((t, n) => (
              <div key={t}>
                {n < 3 ? (
                  <span className="absolute left-[92px] flex size-3.5 items-center justify-center rounded bg-purple-cta" style={{ top: t }}>
                    <img src="/blog/icons/check.svg" alt="" className="size-2.5" />
                  </span>
                ) : (
                  <span className="absolute left-[92px] size-3.5 rounded border-[1.5px] border-purple-cta" style={{ top: t }} />
                )}
                <span className="absolute left-[114px] h-1.5 rounded-[3px] bg-[#e3dff7]" style={{ top: t + 1, width: [72, 58, 66, 50][n] }} />
                <span className="absolute left-[114px] h-1 rounded-sm bg-[#efecfb]" style={{ top: t + 11, width: [48, 34, 42, 26][n] }} />
              </div>
            ))}
          </>
        )}
        {kind === "Explainer" && (
          <>
            <img src="/blog/icons/sheet.svg" alt="" className="absolute top-[28px] left-[51px] h-[228px] w-[180px] max-w-none" />
            <div className="absolute top-[56px] left-[87px] h-2 w-[70px] rounded bg-deep-purple" />
            <div className="absolute top-[70px] left-[87px] h-1.5 w-12 rounded-[3px] bg-[#c9c4ee]" />
            <div className="absolute top-[110px] left-[113px] h-0.5 w-[58px] bg-periwinkle" />
            {[
              { l: 87, c: "bg-deep-purple text-white", t: "Ch" },
              { l: 129, c: "bg-periwinkle text-deep-purple", t: "Hd" },
              { l: 171, c: "bg-accent-yellow text-deep-purple", t: "Sub" },
            ].map((d) => (
              <span key={d.t} className={`absolute top-[98px] flex size-[26px] items-center justify-center rounded-full font-mono text-[9px] font-medium ${d.c}`} style={{ left: d.l }}>
                {d.t}
              </span>
            ))}
            <div className="absolute top-[140px] left-[87px] flex h-11 w-[108px] items-center justify-center rounded-lg bg-lavender font-mono text-[14px] font-semibold text-purple-cta">8471.30.10</div>
            <div className="absolute top-[194px] left-[87px] h-[5px] w-20 rounded-[3px] bg-[#e3dff7]" />
            <div className="absolute top-[205px] left-[87px] h-[5px] w-14 rounded-[3px] bg-[#e3dff7]" />
          </>
        )}
        {kind === "Calculator" && (
          <>
            <div className={`absolute top-[32px] left-[75px] h-[196px] w-[132px] rounded-2xl bg-deep-purple ${shadow}`} />
            <div className="absolute top-[46px] left-[87px] flex h-10 w-[108px] items-center justify-end rounded-lg bg-lavender pr-2 font-mono text-[14px] font-semibold text-deep-purple">₹ 4,82,600</div>
            {[100, 129, 158, 187].flatMap((t, r) =>
              [87, 116, 145, 174].map((l, c) => (
                <span
                  key={`${t}-${l}`}
                  className={`absolute size-[21px] rounded-md ${c < 3 ? "bg-purple-cta" : r === 3 ? "bg-accent-yellow" : "bg-periwinkle"}`}
                  style={{ top: t, left: l }}
                />
              )),
            )}
          </>
        )}
      </div>
    </div>
  );
}
