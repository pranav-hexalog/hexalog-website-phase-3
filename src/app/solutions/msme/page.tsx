import type { Metadata } from "next";
import { SolutionPage } from "@/components/solutions/SolutionPage";
import { msmeContent } from "@/data/solutions/enterprise";

export const metadata: Metadata = { title: msmeContent.name, description: msmeContent.hero.intro };

export default function Page() {
  return <SolutionPage c={msmeContent} />;
}
