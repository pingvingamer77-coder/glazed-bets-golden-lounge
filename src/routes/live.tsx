import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { LiveBets } from "@/components/glazedbets-sections";

export const Route = createFileRoute("/live")({
  head: () => ({
    meta: [
      { title: "Live Bets — GlazedFlip" },
      { name: "description", content: "Watch live GlazedFlip wins across Coinflip, Dice, Jackpot, Mines, Crash, and more." },
      { property: "og:title", content: "Live Bets — GlazedFlip" },
      { property: "og:description", content: "Real-time wins happening on GlazedFlip." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LivePage,
});

function LivePage(): ReactElement {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <LiveBets fullHeight />
    </main>
  );
}