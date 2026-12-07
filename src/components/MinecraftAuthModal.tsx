import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactElement, type ReactNode } from "react";
import { getPlayerBalance } from "@/lib/glazed.functions";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const STORAGE_KEY = "glazedbets_player";
const VERIFY_DURATION_SECONDS = 300;
const POLL_INTERVAL_MS = 3000;
const IGN_PATTERN = /^[A-Za-z0-9_]{3,16}$/u;

export interface PlayerSession {
  ign: string;
  balance: number;
  /** Secure session token issued by the server after bot verification. */
  token?: string | undefined;
}

interface PlayerAuthContextValue {
  player: PlayerSession | null;
  openAuthModal: () => void;
  setBalance: (balance: number) => void;
  discordLinked: boolean;
  setDiscordLinked: (linked: boolean) => void;
  logout: () => void;
}

const PlayerAuthContext = createContext<PlayerAuthContextValue | null>(null);

export function isValidMinecraftIgn(value: string): boolean {
  return IGN_PATTERN.test(value.trim());
}

export function generateVerificationAmount(): number {
  return Math.floor(Math.random() * 900) + 100;
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function getMcHeadUrl(ign: string): string {
  return `https://mc-heads.net/avatar/${encodeURIComponent(ign)}/64`;
}

export function usePlayerAuth(): PlayerAuthContextValue {
  const ctx = useContext(PlayerAuthContext);
  if (ctx === null) {
    throw new Error("usePlayerAuth must be used inside PlayerAuthProvider");
  }
  return ctx;
}

export function PlayerAuthProvider({ children }: { children: ReactNode }): ReactElement {
  const [player, setPlayer] = useState<PlayerSession | null>(null);
  const [open, setOpen] = useState(false);
  const [discordLinked, setDiscordLinked] = useState(false);
  const currentIgn = player?.ign;

  useEffect(() => {
    setDiscordLinked(false);
    if (currentIgn === undefined) return;
    void getPlayerBalance({ data: { ign: currentIgn } })
      .then((r) => setDiscordLinked(r.discordLinked))
      .catch(() => undefined);
  }, [currentIgn]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) return;
      const parsed = JSON.parse(raw) as Partial<PlayerSession>;
      if (typeof parsed.ign === "string" && isValidMinecraftIgn(parsed.ign) && typeof parsed.balance === "number") {
        const ign = parsed.ign;
        const token = typeof parsed.token === "string" ? parsed.token : undefined;
        setPlayer({ ign, balance: 0, token });
        void getPlayerBalance({ data: { ign } })
          .then(({ balance }) => savePlayer({ ign, balance, token }))
          .catch(() => undefined);
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const savePlayer = useCallback((next: PlayerSession): void => {
    setPlayer(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, []);

  const setBalance = (balance: number): void => {
    setPlayer((prev) => {
      if (prev === null) return prev;
      const next = { ...prev, balance };
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const logout = (): void => {
    setPlayer(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <PlayerAuthContext.Provider value={{ player, openAuthModal: () => setOpen(true), setBalance, discordLinked, setDiscordLinked, logout }}>
      {children}
      <MinecraftAuthModal open={open} onOpenChange={setOpen} player={player} onVerified={savePlayer} onLogout={logout} />
    </PlayerAuthContext.Provider>
  );
}

function MinecraftAuthModal({
  open,
  onOpenChange,
  player,
  onVerified,
  onLogout,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: PlayerSession | null;
  onVerified: (session: PlayerSession) => void;
  onLogout: () => void;
}): ReactElement {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [ignInput, setIgnInput] = useState("");
  const [ign, setIgn] = useState("");
  const [ignError, setIgnError] = useState("");
  const [amount, setAmount] = useState<number>(100);
  const [secondsLeft, setSecondsLeft] = useState<number>(VERIFY_DURATION_SECONDS);

  const isExpired = secondsLeft === 0;

  useEffect(() => {
    if (!open) return;
    if (player !== null) {
      setStep(4);
      return;
    }
    setStep(1);
    setIgnError("");
  }, [open, player]);

  const startPaymentStep = (): void => {
    setAmount(generateVerificationAmount());
    setSecondsLeft(VERIFY_DURATION_SECONDS);
    setStep(3);
  };

  useEffect(() => {
    if (!open || step !== 3 || isExpired) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, step, isExpired]);

  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    // Stops automatically when the timer hits 0 (isExpired) or the modal closes.
    if (!open || step !== 3 || isExpired || ign === "") return;
    const controller = new AbortController();
    let done = false;
    let interval = 0;
    const poll = async (): Promise<void> => {
      if (done) return;
      try {
        const url = `/api/verify?ign=${encodeURIComponent(ign)}&amount=${amount}`;
        const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { success?: unknown; token?: unknown; player?: { ign?: unknown; balance?: unknown } };
        if (data.success !== true || done) return;
        done = true;
        window.clearInterval(interval);
        const verifiedIgn = typeof data.player?.ign === "string" ? data.player.ign : ign;
        const rawBalance = Number(data.player?.balance);
        onVerifiedRef.current({ ign: verifiedIgn, balance: Number.isFinite(rawBalance) ? rawBalance : 0, token: typeof data.token === "string" ? data.token : undefined });
        onOpenChangeRef.current(false);
      } catch {
        // Ignore transient network errors or aborts while polling
      }
    };
    interval = window.setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);
    void poll();
    return () => {
      done = true;
      controller.abort();
      window.clearInterval(interval);
    };
  }, [open, step, isExpired, ign, amount]);

  const handleStep1Submit = (e: FormEvent): void => {
    e.preventDefault();
    const trimmed = ignInput.trim();
    if (!isValidMinecraftIgn(trimmed)) {
      setIgnError("Enter a valid Minecraft username (3–16 letters, numbers, or underscores).");
      return;
    }
    setIgn(trimmed);
    setIgnError("");
    setStep(2);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl border-2 border-border bg-card p-6 text-foreground">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">
            {step === 1 && "Minecraft Login"}
            {step === 2 && "Verify Skin"}
            {step === 3 && "Verify Account Ownership"}
            {step === 4 && "Logged In"}
          </DialogTitle>
          <DialogDescription className="text-sm font-semibold text-muted-foreground">
            {step === 1 && "Enter your DonutSMP Minecraft username to continue."}
            {step === 2 && "Confirm this is your Minecraft avatar."}
            {step === 3 && "Complete the in-game payment before the timer expires."}
            {step === 4 && "Your Minecraft account is verified."}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="mc-ign-input" className="block text-sm font-extrabold">
                Minecraft Username
              </label>
              <input
                id="mc-ign-input"
                type="text"
                value={ignInput}
                onChange={(e) => {
                  setIgnInput(e.target.value);
                  if (ignError !== "") setIgnError("");
                }}
                placeholder="Minecraft Username"
                autoComplete="username"
                className="w-full rounded-xl border-2 border-border bg-background px-3.5 py-2.5 font-bold text-foreground outline-hidden placeholder:text-muted-foreground focus:border-secondary"
              />
              {ignError !== "" && <p className="text-sm font-bold text-destructive">{ignError}</p>}
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-neon px-4 py-2.5 font-black text-primary-foreground shadow-[inset_0_-3px_0_rgb(0_0_0/0.25)] transition hover:glow-pink"
            >
              Next
            </button>
          </form>
        )}

        {step === 2 && (
          <div className="flex flex-col items-center gap-4 text-center">
            <img
              src={getMcHeadUrl(ign)}
              alt={`${ign} Minecraft skin`}
              width={64}
              height={64}
              className="size-16 rounded-xl border-2 border-border bg-background [image-rendering:pixelated]"
            />
            <div>
              <p className="text-lg font-black">{ign}</p>
              <p className="mt-1 text-base font-extrabold text-secondary">Is this you?</p>
            </div>
            <div className="grid w-full grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border-2 border-border bg-background px-4 py-2.5 font-black text-foreground transition hover:bg-accent"
              >
                No
              </button>
              <button
                type="button"
                onClick={startPaymentStep}
                className="rounded-xl bg-secondary px-4 py-2.5 font-black text-secondary-foreground shadow-[inset_0_-3px_0_rgb(0_0_0/0.25)] transition hover:glow-cyan"
              >
                Yes
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 text-center">
            <p className="rounded-xl border-2 border-border bg-background p-4 text-sm font-bold leading-relaxed">
              To verify you own this account, pay the bot in-game:{" "}
              <span className="mt-2 block font-mono text-lg font-black text-gold">/pay fxzy67 {amount}</span>
            </p>
            <p className="text-2xl font-black tabular-nums text-secondary" aria-label="Verification countdown">
              {formatCountdown(secondsLeft)}
            </p>
            {isExpired ? (
              <button
                type="button"
                onClick={startPaymentStep}
                className="w-full rounded-xl bg-primary px-4 py-2.5 font-black text-primary-foreground shadow-[inset_0_-3px_0_rgb(0_0_0/0.25)] transition hover:glow-pink"
              >
                Retry
              </button>
            ) : (
              <p className="text-xs font-bold text-muted-foreground">Waiting for payment confirmation...</p>
            )}
          </div>
        )}

        {step === 4 && player !== null && (
          <div className="flex flex-col items-center gap-4 text-center">
            <img
              src={getMcHeadUrl(player.ign)}
              alt={`${player.ign} Minecraft head`}
              width={64}
              height={64}
              className="size-16 rounded-xl border-2 border-border bg-background [image-rendering:pixelated]"
            />
            <div>
              <p className="text-xl font-black">{player.ign}</p>
              <p className="mt-1 flex items-center justify-center gap-1.5 text-lg font-black text-gold">
                <span className="grid size-4 shrink-0 place-items-center rounded bg-gold text-[10px] font-black text-primary-foreground">G</span>
                {player.balance.toLocaleString("en-US")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onLogout();
                setIgnInput("");
                setIgn("");
                setStep(1);
              }}
              className="w-full rounded-xl border-2 border-border bg-background px-4 py-2.5 text-sm font-black text-foreground transition hover:bg-accent"
            >
              Log Out
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}