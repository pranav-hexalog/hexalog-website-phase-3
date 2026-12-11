@AGENTS.md

# Hexalog website — working rules

Next.js 16 (App Router, Turbopack) + Tailwind v4 + TypeScript. Node is in `~/.local/node/bin`.
Dev: `npm run dev` → http://localhost:3000. Checks before finishing: `npx tsc --noEmit && npx eslint .`

## Keep token use low
- One page per session. Read this file, then only the files you need.
- Don't spawn subagents. Don't take screenshots except one final check per page;
  verify layout with DOM measurements (headless Chrome + CDP) instead.
- Figma: one `get_metadata`/screenshot of the page frame, then `get_design_context`
  only for sections whose layout is new. Reuse existing components for the rest.
- If the dev server serves stale CSS/JS: `pkill -f "next dev"; rm -rf .next/dev; npm run dev`.

## Sources
- Figma file `jIWDAvn9QTIKYctSC5sY1R`, page "Work Area" (`1:56`).
  - D2C v3 `40000155:2130` (built: `/solutions/d2c-brands`)
  - Enterprise v3 `40000162:2130`, MSME v3 `40000162:4621` (same structure as D2C)
- hexalog.in is the visual/behaviour reference where the user says so
  (With/Without section, pre-footer, footer certificate carousel).
- Figma is 1440px wide; the user views at 1920 — check wide screens.

## Where things live
- Page content: `src/data/**` (D2C: `src/data/solutions/d2c.ts`). New solution pages =
  new data file + new route reusing the D2C sections.
- Design tokens + shared keyframes: `src/app/globals.css` (`@theme`).
- Layout (shared on every page): `src/components/layout/` — header, footer, `CertificationCarousel`.
- Buttons/banners: `src/components/ui/` — `NotchedButton` (variants nav/cta/yellow), `GhostButton`,
  `CtaBanner` (FAQ/Glossary), `PageHero`, `SearchField`.
- Solution sections: `src/components/solutions/` —
  `SolutionHero`, `LogoRail`, `MetricsBar`, `WayComparison` (With/Without, hexalog.in clone),
  `WhyChoose` (clouds + Hexu rise), `OmsShowcase` (stacked screens), `Testimonials` (auto-rotate),
  `SolutionFaq`, `PrefooterCard` (hexalog.in pre-footer), helpers `Highlight`, `InView`.
- 3D (heavy, avoid editing unless asked): `src/components/immersive/route-map/RouteMapChain`,
  `src/components/immersive/hexalog-way/HexalogWayFlight`. Scroll-driven with settle-to-step;
  the user rejected autoplay.
- Assets: `public/solutions/<section>/`, `public/images/`.

## User preferences
- Wants to learn: explain briefly; when asked "show me first", don't edit until approved.
- Placeholder copy is fine; mark it `placeholder`/TODO in data files.
- Sticky stacks: use spacer elements, never margins, on sticky children.
