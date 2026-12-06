import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactElement } from "react";
import { zodValidator } from "@tanstack/zod-adapter";
import { useServerFn } from "@tanstack/react-start";
import { GamesSection, gamesSearchSchema } from "@/components/glazedbets-sections";
import { MinecraftCoinflip } from "@/components/games/Coinflip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePlayerAuth } from "@/components/MinecraftAuthModal";
import { playCoinflip } from "@/lib/glazed.functions";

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
  const { player, openAuthModal, setBalance } = usePlayerAuth();
  const play = useServerFn(playCoinflip);
  const [coinflipOpen, setCoinflipOpen] = useState(false);

  function openCoinflip(): void {
    if (player === null) {
      openAuthModal();
      return;
    }
    setCoinflipOpen(true);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <GamesSection
        tab={tab}
        q={q}
        onTabChange={(nextTab) => { void navigate({ to: ".", search: (prev) => ({ ...prev, tab: nextTab }), replace: true }); }}
        onQueryChange={(nextQ) => { void navigate({ to: ".", search: (prev) => ({ ...prev, q: nextQ }), replace: true }); }}
        onCoinflipClick={openCoinflip}
      />
      {player !== null && (
        <Dialog open={coinflipOpen} onOpenChange={setCoinflipOpen}>
          <DialogContent className="max-h-[calc(100vh-2rem)] w-[calc(100%_-_2rem)] max-w-5xl overflow-y-auto border-0 bg-transparent p-0 shadow-none sm:rounded-2xl [&>button:last-child]:hidden">
            <DialogTitle className="sr-only">Coinflip</DialogTitle>
            <DialogDescription className="sr-only">Choose heads or tails and flip for a 1.96x payout.</DialogDescription>
            <MinecraftCoinflip
              balance={player.balance}
              ign={player.ign}
              onClose={() => setCoinflipOpen(false)}
              onPlay={async ({ betAmount, choice }) => {
                if (player.token === undefined) throw new Error("Please log out and log in again to play.");
                const result = await play({ data: { ign: player.ign, token: player.token, betAmount, choice } });
                setBalance(result.newBalance);
                return result;
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}
