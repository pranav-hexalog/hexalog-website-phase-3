import type { Metadata } from "next";
import { SolutionPage } from "@/components/solutions/SolutionPage";
import { d2cContent } from "@/data/solutions/d2c";

export const metadata: Metadata = { title: d2cContent.name, description: d2cContent.hero.intro };

/** Solutions / D2C brands — Figma "Solutions / D2C brands | Hexalog — v3". */
export default function Page() {
  return <SolutionPage c={d2cContent} />;
}
