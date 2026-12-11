import type { Metadata } from "next";
import { BlogExplorer } from "@/components/blog/BlogExplorer";
import { CorridorBrief } from "@/components/blog/CorridorBrief";
import { LatestSlider } from "@/components/blog/LatestSlider";
import { PageHero } from "@/components/ui/PageHero";
import { brief, handbook, hero, insights, latest, popularTopics, topics } from "@/data/blog";

export const metadata: Metadata = { title: "Blog", description: hero.intro };

/** Blog landing — section order follows Figma "Blog Landing | Hexalog — v1" (40000561:25653). */
export default function BlogPage() {
  return (
    <>
      <PageHero
        breadcrumb="Blog"
        title={hero.title}
        intro={hero.intro}
        illustration={{
          src: "/blog/hero/browser-card.png",
          intrinsic: { width: 1024, height: 683 },
          // Figma mask frame 590×380 at (795, 293) on the 1440 frame → (675, 197) in the 1200 column.
          frame: { left: 675, top: 197, width: 590, height: 380 },
          // Image is centred in its Figma bounding box and tilted −5.91°; the frame clips the bottom flat.
          crop: { left: "-8.52%", top: "8.63%", width: "111.73%", height: "115.73%" },
          rotate: -5.91,
          glow: { left: 754, top: 228 },
        }}
      />
      <LatestSlider heading={latest.heading} intro={latest.intro} items={latest.items} />
      <BlogExplorer topics={topics} insights={insights} handbook={handbook} popularTopics={popularTopics} />
      <CorridorBrief brief={brief} />
    </>
  );
}
