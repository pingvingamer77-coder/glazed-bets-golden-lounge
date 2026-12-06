import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ignSchema = z.string().regex(/^[A-Za-z0-9_]{3,16}$/u);

export const getPlayerBalance = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ ign: ignSchema }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("players")
      .select("balance")
      .ilike("ign", data.ign)
      .maybeSingle();
    return { balance: row?.balance ?? 0 };
  });

export const getLiveBets = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("live_bets")
    .select("id, ign, amount, game")
    .order("created_at", { ascending: false })
    .limit(10);
  return data ?? [];
});

export const recordLiveBet = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ ign: ignSchema, amount: z.number().int().positive().max(1_000_000_000_000), game: z.enum(["Coinflip", "Dice"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: player } = await supabaseAdmin.from("players").select("ign").ilike("ign", data.ign).maybeSingle();
    if (player === null) throw new Error("Player not found");
    const { error } = await supabaseAdmin.from("live_bets").insert({ ign: player.ign, amount: data.amount, game: data.game });
    if (error !== null) throw new Error("Could not record bet");
    return { ok: true };
  });

export const requestWithdrawal = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(20).max(200), amount: z.number().int().positive().max(1_000_000_000_000) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolvePlayerSession } = await import("./player-session.server");
    const ign = await resolvePlayerSession(supabaseAdmin, data.token);
    if (ign === null) return { status: "unauthorized", balance: null };
    const { data: rows, error } = await supabaseAdmin.rpc("request_withdrawal", { _ign: ign, _amount: data.amount });
    if (error !== null) throw new Error("Could not request withdrawal");
    const row = rows?.[0];
    return { status: row?.status ?? "error", balance: row?.balance === null || row?.balance === undefined ? null : Number(row.balance) };
  });

export const playCoinflip = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      ign: ignSchema,
      token: z.string().min(20).max(200),
      betAmount: z.number().int().positive().refine(Number.isSafeInteger),
      choice: z.enum(["heads", "tails"]),
    }).parse(d),
  )
  .handler(async ({ data }) => {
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
  });
