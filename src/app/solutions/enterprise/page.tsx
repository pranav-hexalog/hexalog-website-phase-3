import type { Metadata } from "next";
import { SolutionPage } from "@/components/solutions/SolutionPage";
import { enterpriseContent } from "@/data/solutions/enterprise";

export const metadata: Metadata = { title: enterpriseContent.name, description: enterpriseContent.hero.intro };

export default function Page() {
  return <SolutionPage c={enterpriseContent} />;
}
