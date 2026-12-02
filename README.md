# Hexalog Website — Phase 3 (Resources)

Next.js 16 (App Router) + Tailwind CSS v4 build of the **FAQ** and **Glossary** pages from the
Figma file _Hexalog – Website_ → section "Phase 3 – In Progress".

```bash
npm install
npm run dev     # http://localhost:3000/faq and /glossary
npm run build   # production build (all pages are static)
```

## Where things live

| What | Where |
| --- | --- |
| FAQ questions & answers | `src/data/faq.ts` |
| Glossary terms, topics & definitions | `src/data/glossary.ts` |
| Header / footer links, legal entities, socials | `src/data/navigation.ts` |
| Design tokens (colours, fonts, type styles) | `src/app/globals.css` (`@theme`) |
| Header, announcement bar, footer | `src/components/layout/` |
| Hero, CTA banner, buttons, search field | `src/components/ui/` |
| FAQ accordion + category rail + search | `src/components/faq/` |
| Glossary tabs + term rows + search | `src/components/glossary/` |
| Analytics hook (search + "Was this helpful?") | `src/lib/analytics.ts` |

Items without real copy yet are marked `placeholder` in the data files and render in muted italics.
Fill in `answer` / `definition` (plus optional `inPractice`, `chinaIndia`, `relatedTerms`) and the
placeholder styling goes away automatically.

## Features

- Live search on both pages; topic tabs on the Glossary; scroll-spy category rail on the FAQ.
- Deep links: `/faq#how-do-i-export-goods-from-india`, `/glossary#bill-of-entry-boe` open and scroll to the item.
- "Was this helpful?" votes persist in `localStorage` and fire `track()` events (`hexalog:analytics` DOM event).
- Related-term chips jump to the matching glossary term, or search for it if it isn't in the list yet.
- FAQPage / DefinedTermSet JSON-LD for search engines (only real answers are included).
- Responsive: designs are 1440px desktop; tablet/mobile layouts were inferred.

## Fonts

- **Geist** and **Inter** load from Google Fonts via `next/font`.
- **Hauora** (display) is self-hosted from `src/app/fonts/HauoraGX.ttf`.
