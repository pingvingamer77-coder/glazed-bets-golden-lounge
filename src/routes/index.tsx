import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { zodValidator } from "@tanstack/zod-adapter";
import { FadeIn } from "@/components/FadeIn";
import { GamesSection, gamesSearchSchema, Hero } from "@/components/glazedbets-sections";
import { SidebarWidget } from "@/components/SidebarWidget";

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(gamesSearchSchema),
  head: () => ({
    meta: [
      { title: "GlazedFlip — The Sweetest Wins" },
      { name: "description", content: "Premium DonutSMP casino: Coinflip, Dice, Jackpot, Mines, Crash and more." },
      { property: "og:title", content: "GlazedFlip — The Sweetest Wins" },
      { property: "og:description", content: "Premium DonutSMP casino for Minecraft players." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index(): ReactElement {
  const { tab, q } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <main className="min-w-0 space-y-6">
        <FadeIn><Hero /></FadeIn>
        <GamesSection
          tab={tab}
          q={q}
          onTabChange={(nextTab) => { void navigate({ to: ".", search: (prev) => ({ ...prev, tab: nextTab }), replace: true }); }}
          onQueryChange={(nextQ) => { void navigate({ to: ".", search: (prev) => ({ ...prev, q: nextQ }), replace: true }); }}
        />
      </main>
      <FadeIn delay={0.1}><SidebarWidget /></FadeIn>
    </div>
  );
}
