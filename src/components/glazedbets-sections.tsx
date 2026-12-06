import { Link, useLocation } from "@tanstack/react-router";
import { Crown, Gamepad2, Home, LayoutGrid, Radio, Search, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactElement } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DISCORD_OAUTH_URL } from "@/lib/discord";
import { getLiveBets } from "@/lib/glazed.functions";
import { FadeIn } from "@/components/FadeIn";
import { getMcHeadUrl, usePlayerAuth } from "@/components/MinecraftAuthModal";
import { formatNumber } from "@/lib/utils";
import blackjackArt from "@/assets/game-blackjack.jpg.asset.json";
import coinflipArt from "@/assets/game-coinflip.jpg.asset.json";
import crashArt from "@/assets/game-crash.jpg.asset.json";
import diceArt from "@/assets/game-dice.jpg.asset.json";
import jackpotArt from "@/assets/game-jackpot.jpg.asset.json";
import minesArt from "@/assets/game-mines.jpg.asset.json";
import plinkoArt from "@/assets/game-plinko.jpg.asset.json";
import towersArt from "@/assets/game-towers.jpg.asset.json";

export const categories = ["All", "Originals", "Multiplayer", "Table"] as const;
export type Category = (typeof categories)[number];

export { DISCORD_OAUTH_URL } from "@/lib/discord";

export const gamesSearchSchema = z.object({
  tab: z.enum(categories).default("All"),
  q: z.string().default(""),
});

interface Game {
  name: string;
  art: string;
  tint: string;
  category: Exclude<Category, "All">;
  isNew?: boolean;
}

const games: Array<Game> = [
  { name: "Coinflip", art: coinflipArt.url, tint: "from-secondary/70", category: "Multiplayer" },
  { name: "Dice", art: diceArt.url, tint: "from-primary/70", category: "Originals" },
  { name: "Jackpot", art: jackpotArt.url, tint: "from-gold/70", category: "Multiplayer" },
  { name: "Mines", art: minesArt.url, tint: "from-secondary/60", category: "Originals" },
  { name: "Crash", art: crashArt.url, tint: "from-secondary/60", category: "Originals", isNew: true },
  { name: "Plinko", art: plinkoArt.url, tint: "from-primary/60", category: "Originals", isNew: true },
  { name: "Blackjack", art: blackjackArt.url, tint: "from-secondary/60", category: "Table" },
  { name: "Towers", art: towersArt.url, tint: "from-primary/60", category: "Originals" },
];


export function Coin({ className = "size-5" }: { className?: string }): ReactElement {
  return (
    <span className={`grid shrink-0 place-items-center rounded-md bg-gold font-black text-[10px] text-primary-foreground ring-2 ring-gold/40 ${className}`}>
      G
    </span>
  );
}

export function Frost(): ReactElement {
  return <div aria-hidden className="frost-edge pointer-events-none absolute inset-x-3 -top-1 h-2.5" />;
}

export function Header(): ReactElement {
  const { pathname } = useLocation();
  const { player, openAuthModal } = usePlayerAuth();
  return (
    <header className="sticky top-0 z-30 border-b-2 border-border bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-full bg-neon glow-pink">
            <span className="size-3 rounded-full bg-background" />
          </span>
          <span className="hidden text-xl font-black sm:inline">Glazed<span className="text-neon">Flip</span></span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          <Link to="/games" className={`flex items-center gap-2 rounded-xl px-3 py-2 font-extrabold transition ${pathname === "/games" ? "bg-card text-foreground" : "text-muted-foreground hover:bg-card hover:text-foreground"}`}>
            <Gamepad2 className="size-5" /> Games
          </Link>
          <Link to="/live" className={`flex items-center gap-2 rounded-xl px-3 py-2 font-extrabold transition ${pathname === "/live" ? "bg-card text-foreground" : "text-muted-foreground hover:bg-card hover:text-foreground"}`}>
            <Radio className="size-5" /> Live
          </Link>
        </nav>
        <div className="ml-auto flex items-center">
          <div className="flex items-center gap-2 rounded-l-xl border-2 border-r-0 border-border bg-card px-3 py-1.5" aria-label="Wallet Balance">
            <Coin />
            <span className="font-black text-gold tabular-nums">
              {player !== null ? formatNumber(player.balance) : "0"}
            </span>
          </div>
          <Link to="/wallet" aria-label="Wallet" className="rounded-r-xl bg-secondary px-3 py-2 text-secondary-foreground shadow-[inset_0_-3px_0_rgb(0_0_0/0.25)]">
            <Wallet className="size-5" />
          </Link>
        </div>
        {player !== null ? (
          <button
            type="button"
            onClick={openAuthModal}
            className="flex items-center gap-2 rounded-xl border-2 border-border bg-card px-2.5 py-1.5 text-sm font-black text-foreground transition hover:border-secondary"
          >
            <img src={getMcHeadUrl(player.ign)} alt={player.ign} width={24} height={24} className="size-6 rounded-md [image-rendering:pixelated]" />
            <span className="hidden max-w-24 truncate sm:inline">{player.ign}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={openAuthModal}
            className="rounded-xl border-2 border-border bg-card px-3 py-2 text-sm font-black text-foreground transition hover:border-secondary"
          >
            Login
          </button>
        )}
        <a
          href={DISCORD_OAUTH_URL}
          className="rounded-xl bg-primary px-3 py-2 text-sm font-black text-primary-foreground shadow-[inset_0_-3px_0_rgb(0_0_0/0.25)] hover:glow-pink"
        >
          <span className="sm:hidden">Discord</span>
          <span className="hidden sm:inline">Connect Discord</span>
        </a>
      </div>
    </header>
  );
}

export function PlayerCard(): ReactElement {
  const { player } = usePlayerAuth();
  return (
    <section className="relative h-full overflow-hidden rounded-2xl border-2 border-border bg-card p-5">
      <Frost />
      <div className="absolute -right-10 -top-10 size-48 rounded-full bg-gold/20 blur-3xl" />
      <div className="relative flex items-center gap-4">
        {player !== null ? (
          <img
            src={getMcHeadUrl(player.ign)}
            alt={`${player.ign} Minecraft head`}
            width={64}
            height={64}
            className="size-16 shrink-0 rounded-xl border-2 border-border bg-background [image-rendering:pixelated]"
          />
        ) : (
          <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-neon text-2xl font-black text-primary-foreground">G</div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-black">{player !== null ? player.ign : "Guest Player"}</p>
          <p className="flex items-center gap-1.5 font-black text-gold">
            <Coin className="size-4" />
            {player !== null ? formatNumber(player.balance) : "0"}
          </p>
          <span className="mt-1 inline-flex items-center gap-1 rounded-lg bg-secondary/15 px-2 py-0.5 text-sm font-extrabold text-secondary">
            <Crown className="size-4" /> Sprinkle Rank
          </span>
        </div>
      </div>
      <div className="relative mt-4">
        <div className="mb-1.5 flex justify-between text-sm font-bold text-muted-foreground">
          <span>120K to wager for <span className="text-primary">Glazed</span></span><span>47%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-background">
          <div className="h-full w-[47%] rounded-full bg-neon" />
        </div>
      </div>
    </section>
  );
}

export function Hero(): ReactElement {
  return (
    <section className="relative h-full overflow-hidden rounded-2xl border-2 border-border bg-card p-6 sm:p-8">
      <Frost />
      <img src={jackpotArt.url} alt="" fetchPriority="high" className="absolute -right-6 bottom-0 h-full w-40 object-cover opacity-90 [mask-image:linear-gradient(to_left,black_40%,transparent)] sm:w-64" />
      <div className="relative max-w-sm">
        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-secondary"><Sparkles className="size-4" /> Built for DonutSMP</span>
        <h1 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">GlazedFlip — <span className="text-neon">The Sweetest Wins.</span></h1>
        <Link to="/games" className="mt-5 inline-block rounded-xl bg-neon px-6 py-3 font-black text-primary-foreground shadow-[inset_0_-4px_0_rgb(0_0_0/0.25)] glow-pink transition hover:scale-105">
          Play Now
        </Link>
      </div>
    </section>
  );
}

function GameTile({ game, eager, onCoinflipClick }: { game: Game; eager: boolean; onCoinflipClick?: (() => void) | undefined }): ReactElement {
  const content = (
    <>
      <Frost />
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border-2 border-border transition duration-300 group-hover:-translate-y-1 group-hover:border-frost/60">
        <img src={game.art} alt={game.name} loading={eager ? "eager" : "lazy"} className="size-full object-cover transition duration-500 group-hover:scale-110" />
        <div className={`absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t ${game.tint} to-transparent`} />
        {game.isNew === true && (
          <span className="absolute left-2 top-2 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-black uppercase text-primary-foreground">New</span>
        )}
        <span className="absolute inset-x-0 bottom-2 text-center text-base font-black drop-shadow-[0_2px_2px_rgb(0_0_0/0.8)] sm:text-lg">{game.name}</span>
      </div>
    </>
  );
  if (game.name === "Coinflip" && onCoinflipClick !== undefined) {
    return <button type="button" onClick={onCoinflipClick} className="group relative block w-full">{content}</button>;
  }
  return <Link to="/games" className="group relative block">{content}</Link>;
}

export function GamesSection({
  tab,
  q,
  onTabChange,
  onQueryChange,
  onCoinflipClick,
}: {
  tab: Category;
  q: string;
  onTabChange: (tab: Category) => void;
  onQueryChange: (q: string) => void;
  onCoinflipClick?: (() => void) | undefined;
}): ReactElement {
  const shown = games.filter((g) => (tab === "All" || g.category === tab) && g.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <section id="games" className="scroll-mt-24">
      <FadeIn delay={0.04}>
        <div className="mb-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <h2 className="flex items-center gap-2 text-2xl font-black"><LayoutGrid className="size-6 text-muted-foreground" />Games</h2>
          <label className="ml-auto flex w-full max-w-60 items-center gap-2 rounded-xl border-2 border-border bg-card px-3 py-2">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search games"
              className="w-full min-w-0 bg-transparent font-bold outline-hidden placeholder:text-muted-foreground"
            />
          </label>
        </div>
        <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border-2 border-border bg-card p-1">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onTabChange(c)}
              className={`shrink-0 rounded-lg px-4 py-2 font-black transition ${tab === c ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {c}
            </button>
          ))}
        </div>
      </FadeIn>
      {shown.length === 0 ? (
        <p className="py-10 text-center font-bold text-muted-foreground">No games match “{q}”.</p>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 lg:grid-cols-4">
          {shown.map((g, i) => (
            <FadeIn key={g.name} delay={i * 0.05}>
              <GameTile game={g} eager={i < 4} onCoinflipClick={onCoinflipClick} />
            </FadeIn>
          ))}
        </div>
      )}
    </section>
  );
}

export function LiveBets({ fullHeight = false }: { fullHeight?: boolean }): ReactElement {
  const fetchBets = useServerFn(getLiveBets);
  const { data: bets = [] } = useQuery({ queryKey: ["live_bets"], queryFn: () => fetchBets(), refetchInterval: 5000 });
  const rows = bets;
  return (
    <FadeIn delay={0.1} className={fullHeight ? "" : "lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]"}>
      <aside className="relative h-full rounded-2xl border-2 border-border bg-card p-4">
        <Frost />
        <p className="mb-3 flex items-center gap-2 font-black">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
          </span>
          Live Bets
        </p>
        <div className={`relative overflow-hidden ${fullHeight ? "h-[28rem]" : "h-72 lg:h-[calc(100%-2rem)]"}`}>
          {rows.length === 0 && <p className="py-6 text-center text-sm font-bold text-muted-foreground">No bets yet.</p>}
          <ul className="space-y-2">
            {rows.map(({ id, ign: user, amount, game }) => (
              <li key={id} className="rounded-xl bg-background/70 p-3 text-sm font-semibold">
                <span className="font-black">{user}</span> <span className="text-muted-foreground">won</span>{" "}
                <span className="inline-flex items-center gap-1 font-black text-gold"><Coin className="size-3.5" />{amount.toLocaleString("en-US")}</span>{" "}
                <span className="text-muted-foreground">on</span> <span className="font-black text-secondary">{game}</span>
              </li>
            ))}
          </ul>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-card to-transparent" />
        </div>
      </aside>
    </FadeIn>
  );
}

export function Footer(): ReactElement {
  return (
    <footer className="border-t-2 border-border pb-24 lg:pb-0">
      <FadeIn delay={0.05} className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm font-bold text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 GlazedFlip. Not affiliated with Mojang or DonutSMP.</p>
        <nav className="flex gap-6">
          <a href="#" className="hover:text-foreground">Terms of Service</a>
          <a href="#" className="flex items-center gap-1 hover:text-foreground"><ShieldCheck className="size-4" />Fairness</a>
          <a href="#" className="hover:text-secondary">Discord</a>
        </nav>
      </FadeIn>
    </footer>
  );
}

const navTabs: Array<{ label: string; Icon: LucideIcon; to: "/" | "/games" | "/live" | "/wallet" }> = [
  { label: "Home", Icon: Home, to: "/" },
  { label: "Games", Icon: Gamepad2, to: "/games" },
  { label: "Live", Icon: Radio, to: "/live" },
  { label: "Wallet", Icon: Wallet, to: "/wallet" },
];

export function BottomNav(): ReactElement {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Bottom Navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t-2 border-border bg-background/95 px-2 pb-3 pt-2 backdrop-blur-xl lg:hidden">
      {navTabs.map(({ label, Icon, to }) => {
        const active = pathname === to;
        return (
          <Link
            key={label}
            to={to}
            className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-xs font-extrabold transition-colors ${active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}