import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { zodValidator } from "@tanstack/zod-adapter";
import { FadeIn } from "@/components/FadeIn";
import { GamesSection, gamesSearchSchema, Hero, LiveBets, PlayerCard } from "@/components/glazedbets-sections";

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(gamesSearchSchema),
  head: () => ({
    meta: [
      { title: "GlazedBets — The Sweetest Wins" },
      { name: "description", content: "Premium DonutSMP casino: Coinflip, Dice, Jackpot, Mines, Crash and more." },
      { property: "og:title", content: "GlazedBets — The Sweetest Wins" },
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
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div id="live" className="order-2 lg:order-1">
        <LiveBets />
      </div>
      <main className="order-1 min-w-0 space-y-6 lg:order-2">
        <div className="grid gap-4 md:grid-cols-2">
          <FadeIn className="h-full"><PlayerCard /></FadeIn>
          <FadeIn delay={0.08} className="h-full"><Hero /></FadeIn>
        </div>
        <GamesSection
          tab={tab}
          q={q}
          onTabChange={(nextTab) => { void navigate({ to: ".", search: (prev) => ({ ...prev, tab: nextTab }), replace: true }); }}
          onQueryChange={(nextQ) => { void navigate({ to: ".", search: (prev) => ({ ...prev, q: nextQ }), replace: true }); }}
        />
      </main>
    </div>
  );
}
