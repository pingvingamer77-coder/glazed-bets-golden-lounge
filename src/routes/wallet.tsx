import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { useState, type ReactElement } from "react";
import { DepositModal, WithdrawModal } from "@/components/WalletModals";
import { FadeIn } from "@/components/FadeIn";
import { Coin, Frost, PlayerCard } from "@/components/glazedbets-sections";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet — GlazedFlip" },
      { name: "description", content: "View your GlazedFlip balance, rank progress, and DonutSMP wallet status." },
      { property: "og:title", content: "Wallet — GlazedFlip" },
      { property: "og:description", content: "Manage your GlazedFlip coin balance and rank progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WalletPage,
});

function WalletPage(): ReactElement {
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <FadeIn>
        <h1 className="flex items-center gap-2 text-2xl font-black">
          <Wallet className="size-6 text-secondary" /> Wallet
        </h1>
      </FadeIn>
      <FadeIn delay={0.05}>
        <PlayerCard />
      </FadeIn>
      <FadeIn delay={0.1}>
        <section className="relative overflow-hidden rounded-2xl border-2 border-border bg-card p-5">
          <Frost />
          <div className="grid gap-4 sm:grid-cols-2">
            <button type="button" onClick={() => setDepositOpen(true)} className="rounded-xl bg-background/70 p-4 text-left transition hover:ring-2 hover:ring-secondary">
              <p className="flex items-center gap-2 text-sm font-extrabold text-secondary">
                <ArrowDownLeft className="size-4" /> Deposits
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xl font-black text-gold">
                <Coin className="size-4" /> Instant via DonutSMP Bot
              </p>
              <p className="mt-1 text-sm font-semibold text-muted-foreground">
                Send coins in-game to credit your GlazedFlip balance automatically.
              </p>
            </button>
            <button type="button" onClick={() => setWithdrawOpen(true)} className="rounded-xl bg-background/70 p-4 text-left transition hover:ring-2 hover:ring-primary">
              <p className="flex items-center gap-2 text-sm font-extrabold text-primary">
                <ArrowUpRight className="size-4" /> Withdrawals
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xl font-black text-gold">
                <Coin className="size-4" /> Queued Payouts
              </p>
              <p className="mt-1 text-sm font-semibold text-muted-foreground">
                Withdrawals are fulfilled directly to your Minecraft username.
              </p>
            </button>
          </div>
        </section>
      </FadeIn>
      <DepositModal open={depositOpen} onOpenChange={setDepositOpen} />
      <WithdrawModal open={withdrawOpen} onOpenChange={setWithdrawOpen} />
    </main>
  );
}