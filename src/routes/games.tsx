import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { zodValidator } from "@tanstack/zod-adapter";
import { GamesSection, gamesSearchSchema } from "@/components/glazedbets-sections";

export const Route = createFileRoute("/games")({
  validateSearch: zodValidator(gamesSearchSchema),
  head: () => ({
    meta: [
      { title: "Games — GlazedFlip" },
      { name: "description", content: "Browse all GlazedFlip games: Coinflip, Dice, Jackpot, Mines, Crash, Plinko, Blackjack, and Towers." },
      { property: "og:title", content: "Games — GlazedFlip" },
      { property: "og:description", content: "Play Originals, Multiplayer, and Table games on GlazedFlip." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GamesPage,
});

function GamesPage(): ReactElement {
  const { tab, q } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <GamesSection
        tab={tab}
        q={q}
        onTabChange={(nextTab) => { void navigate({ to: ".", search: (prev) => ({ ...prev, tab: nextTab }), replace: true }); }}
        onQueryChange={(nextQ) => { void navigate({ to: ".", search: (prev) => ({ ...prev, q: nextQ }), replace: true }); }}
      />
    </main>
  );
}