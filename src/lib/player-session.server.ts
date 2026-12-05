import { createHash, randomBytes } from "node:crypto";
import type { supabaseAdmin as SupabaseAdmin } from "@/integrations/supabase/client.server";

type Db = typeof SupabaseAdmin;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a session for a verified player; only the hash is stored. */
export async function createPlayerSession(db: Db, ign: string): Promise<string | null> {
  const token = randomBytes(32).toString("base64url");
  const { error } = await db.from("player_sessions").insert({ token_hash: hashToken(token), ign });
  return error === null ? token : null;
}

/** Returns the player's name for a valid, unexpired token, else null. */
export async function resolvePlayerSession(db: Db, token: string): Promise<string | null> {
  const { data } = await db
    .from("player_sessions")
    .select("ign")
    .eq("token_hash", hashToken(token))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  return data?.ign ?? null;
}
