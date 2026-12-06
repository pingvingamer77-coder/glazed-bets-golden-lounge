import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Copy, Loader2 } from "lucide-react";
import { useState, type ReactElement } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePlayerAuth } from "@/components/MinecraftAuthModal";
import { getPlayerBalance, requestWithdrawal } from "@/lib/glazed.functions";

export const DEPOSIT_ACCOUNT = "fxzy67";

export function parseAmount(raw: string): number | null {
  if (!raw) return null;
  let str = raw.trim().toLowerCase().replace(/,/g, '');
  let multiplier = 1;

  if (str.endsWith('k')) {
    multiplier = 1000;
    str = str.slice(0, -1);
  } else if (str.endsWith('m')) {
    multiplier = 1000000;
    str = str.slice(0, -1);
  }

  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return null;
  return Math.floor(num * multiplier);
}

const inputCls = "w-full rounded-xl border-2 border-border bg-background px-3 py-2 font-bold outline-hidden focus:border-secondary";
const btnCls = "w-full rounded-xl bg-primary px-4 py-2.5 font-black text-primary-foreground disabled:opacity-50";

export function DepositModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }): ReactElement {
  const { player, setBalance } = usePlayerAuth();
  const fetchBalance = useServerFn(getPlayerBalance);
  const [raw, setRaw] = useState("");
  const [command, setCommand] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const amount = parseAmount(raw);

  const generate = useMutation({
    mutationFn: async () => {
      if (player === null || amount === null) return;
      setCommand(`/pay ${DEPOSIT_ACCOUNT} ${amount}`);
      setMsg(null);
    },
  });
  const check = useMutation({
    mutationFn: async () => {
      if (player === null) return;
      const { balance } = await fetchBalance({ data: { ign: player.ign } });
      setBalance(Number(balance));
      close(false);
    },
    onError: () => setMsg("Could not refresh your balance. Try again."),
  });

  function close(o: boolean): void {
    if (!o) { setRaw(""); setCommand(null); setMsg(null); }
    onOpenChange(o);
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deposit</DialogTitle>
          <DialogDescription>Send coins in-game to add them to your balance.</DialogDescription>
        </DialogHeader>
        {player === null ? <p className="font-semibold text-muted-foreground">Log in with your Minecraft name first.</p> : (
          <div className="space-y-3">
            <label className="block space-y-1 text-sm font-extrabold">
              <span>Amount</span>
              <input className={inputCls} inputMode="text" value={raw} disabled={command !== null} onChange={(e) => setRaw(e.target.value)} placeholder="e.g. 100000" />
            </label>
            {command === null ? (
              <button type="button" className={btnCls} disabled={amount === null || generate.isPending} onClick={() => generate.mutate()}>
                {generate.isPending ? <Loader2 className="mx-auto size-5 animate-spin" /> : "Generate Deposit"}
              </button>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-background/70 p-3">
                  <code className="min-w-0 truncate font-mono font-bold text-gold">{command}</code>
                  <button type="button" aria-label="Copy command" className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => void navigator.clipboard.writeText(command)}>
                    <Copy className="size-4" />
                  </button>
                </div>
                <button type="button" className={btnCls} disabled={check.isPending} onClick={() => check.mutate()}>
                  {check.isPending ? <Loader2 className="mx-auto size-5 animate-spin" /> : "Check Status"}
                </button>
              </>
            )}
            {msg !== null && <p className="text-sm font-bold text-muted-foreground">{msg}</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function WithdrawModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }): ReactElement {
  const { player, setBalance } = usePlayerAuth();
  const withdraw = useServerFn(requestWithdrawal);
  const [raw, setRaw] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const amount = parseAmount(raw);
  const balance = player?.balance ?? 0;
  const tooMuch = amount !== null && amount > balance;

  const req = useMutation({
    mutationFn: async () => {
      if (player === null || amount === null) return;
      if (player.token === undefined) { setMsg({ ok: false, text: "Please log out and log in again to withdraw." }); return; }
      const res = await withdraw({ data: { token: player.token, amount } });
      if (res.balance !== null) setBalance(res.balance);
      if (res.status === "queued") { setMsg({ ok: true, text: "Withdrawal queued. The bot will pay you in-game shortly." }); setRaw(""); }
      else if (res.status === "unauthorized") setMsg({ ok: false, text: "Your login has expired. Please log out and log in again." });
      else if (res.status === "insufficient") setMsg({ ok: false, text: "Amount is greater than your balance." });
      else setMsg({ ok: false, text: "Could not request withdrawal. Try again." });
    },
    onError: () => setMsg({ ok: false, text: "Could not request withdrawal. Try again." }),
  });

  function close(o: boolean): void {
    if (!o) { setRaw(""); setMsg(null); }
    onOpenChange(o);
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw</DialogTitle>
          <DialogDescription>Coins are paid to your Minecraft name by the bot.</DialogDescription>
        </DialogHeader>
        {player === null ? <p className="font-semibold text-muted-foreground">Log in with your Minecraft name first.</p> : (
          <div className="space-y-3">
            <p className="text-sm font-bold text-muted-foreground">Current balance: <span className="text-gold">{balance.toLocaleString()}</span></p>
            <label className="block space-y-1 text-sm font-extrabold">
              <span>Amount</span>
              <input className={inputCls} inputMode="text" value={raw} onChange={(e) => { setRaw(e.target.value); setMsg(null); }} placeholder="e.g. 100000" />
            </label>
            {tooMuch && <p className="text-sm font-bold text-destructive">Amount is greater than your balance.</p>}
            <button type="button" className={btnCls} disabled={amount === null || tooMuch || req.isPending} onClick={() => req.mutate()}>
              {req.isPending ? <Loader2 className="mx-auto size-5 animate-spin" /> : "Request Withdrawal"}
            </button>
            {msg !== null && <p className={`text-sm font-bold ${msg.ok ? "text-secondary" : "text-destructive"}`}>{msg.text}</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
