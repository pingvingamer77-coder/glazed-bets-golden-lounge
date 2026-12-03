import { z } from "zod";
import { DISCORD_LINK_BONUS, DISCORD_REDIRECT_URI } from "./discord";

const bodySchema = z.object({
  code: z.string().min(1).max(200),
  ign: z.string().regex(/^[A-Za-z0-9_]{3,16}$/u),
});

function fail(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

export async function handleDiscordLink(request: Request): Promise<Response> {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Invalid body: need { code, ign }", 400);

  const clientId = process.env["DISCORD_CLIENT_ID"];
  const clientSecret = process.env["DISCORD_CLIENT_SECRET"];
  const botToken = process.env["DISCORD_BOT_TOKEN"];
  const guildId = process.env["DISCORD_GUILD_ID"];
  if (!clientId || !clientSecret || !botToken || !guildId) {
    console.error("[discord] missing Discord secrets");
    return fail("Discord linking is not configured yet", 503);
  }

  const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code: parsed.data.code,
      redirect_uri: DISCORD_REDIRECT_URI,
    }),
  });
  if (!tokenRes.ok) {
    console.error("[discord] token exchange failed", tokenRes.status, await tokenRes.text());
    return fail("Discord code is invalid or expired", 400);
  }
  const token = (await tokenRes.json()) as { access_token?: string };
  if (typeof token.access_token !== "string") return fail("Discord code is invalid or expired", 400);

  const userRes = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!userRes.ok) return fail("Could not read Discord account", 502);
  const user = (await userRes.json()) as { id?: string };
  if (typeof user.id !== "string") return fail("Could not read Discord account", 502);

  const joinRes = await fetch(`https://discord.com/api/guilds/${guildId}/members/${user.id}`, {
    method: "PUT",
    headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ access_token: token.access_token }),
  });
  if (!joinRes.ok) {
    console.error("[discord] guild join failed", joinRes.status, await joinRes.text());
    return fail("Could not add you to the Discord server", 502);
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("link_discord", {
    _ign: parsed.data.ign,
    _discord_id: user.id,
    _bonus: DISCORD_LINK_BONUS,
  });
  const row = data?.[0];
  if (error !== null || row === undefined) {
    console.error("[discord] db error", error);
    return fail("Database error", 500);
  }
  if (row.status === "not_found") return fail("Player not found", 404);
  if (row.status === "already_linked") return fail("This player already linked Discord", 409);
  if (row.status === "discord_in_use") return fail("This Discord account is already linked to another player", 409);
  return Response.json({ ok: true, balance: row.balance, bonus: DISCORD_LINK_BONUS });
}
