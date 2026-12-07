export interface CoinflipInput {
  ign: string;
  token: string;
  betAmount: number;
  choice: "heads" | "tails";
}

export async function settleCoinflip(data: CoinflipInput): Promise<{ win: boolean; multiplier: number; newBalance: number }> {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolvePlayerSession } = await import("./player-session.server");
    const sessionIgn = await resolvePlayerSession(supabaseAdmin, data.token);
    if (sessionIgn === null || sessionIgn.toLowerCase() !== data.ign.toLowerCase()) {
      throw new Error("Your login has expired. Please log out and log in again.");
    }

    const random = new Uint8Array(1);
    crypto.getRandomValues(random);
    const win = ((random[0] ?? 0) & 1) === 0;
    const { data: rows, error } = await supabaseAdmin.rpc("play_coinflip", {
      _ign: sessionIgn,
      _bet_amount: data.betAmount,
      _win: win,
    });
    if (error !== null) throw new Error("Could not settle Coinflip");
    const row = rows?.[0];
    if (row?.status === "insufficient") throw new Error("Insufficient balance");
    if (row?.status === "not_found") throw new Error("Player not found");
    if (row?.status !== "ok") throw new Error("Could not settle Coinflip");
    return { win: row.win, multiplier: Number(row.multiplier), newBalance: Number(row.new_balance) };
}
