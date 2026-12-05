import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { supabaseAdmin as SupabaseAdmin } from "@/integrations/supabase/client.server";

const ignSchema = z.string().regex(/^[A-Za-z0-9_]{3,16}$/u);
const amountInput = z.union([z.number(), z.string().regex(/^\d+$/u).transform(Number)]);
const playerPayload = z.object({ ign: ignSchema.optional(), username: ignSchema.optional(), amount: amountInput })
  .refine((value) => value.ign !== undefined || value.username !== undefined, "Player name is required")
  .refine((value) => value.ign === undefined || value.username === undefined || value.ign.toLowerCase() === value.username.toLowerCase(), "Conflicting player names")
  .transform((value) => ({ ign: value.username ?? value.ign ?? "", amount: value.amount }));
// No business cap; safe integers prevent rounding coin amounts in JavaScript.
const depositSchema = playerPayload.pipe(z.object({ ign: ignSchema, amount: z.number().int().positive().refine(Number.isSafeInteger) }));
const completeSchema = z.object({ id: z.uuid() });
const verifySchema = z.object({ ign: ignSchema, amount: z.number().int().min(100).max(999) });
const verifyPostSchema = playerPayload.pipe(verifySchema);

function isAuthorized(request: Request, bearerOnly = false): boolean {
  const expected = process.env["BOT_API_KEY"] ?? "";
  if (expected === "") {
    return false;
  }
  const auth = request.headers.get("authorization") ?? "";
  if (bearerOnly) {
    const a = Buffer.from(auth);
    const b = Buffer.from(`Bearer ${expected}`);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  const provided = auth.startsWith("Bearer ") ? auth.slice(7) : (request.headers.get("x-api-key") ?? "");
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function unauthorized(): Response {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

async function admin(): Promise<typeof SupabaseAdmin> {
  const mod = await import("@/integrations/supabase/client.server");
  return mod.supabaseAdmin;
}

export async function handlePending(request: Request): Promise<Response> {
  if (!isAuthorized(request, true)) {
    return unauthorized();
  }
  const db = await admin();
  const { data, error } = await db
    .from("withdrawals")
    .select("id, ign, amount")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(1);
  if (error !== null) {
    return Response.json({ error: "Database error" }, { status: 500 });
  }
  return Response.json(data.map((w) => ({ id: w.id, ign: w.ign, amount: Number(w.amount) })), { headers: { "Cache-Control": "no-store" } });
}

export async function handleComplete(request: Request): Promise<Response> {
  if (!isAuthorized(request, true)) {
    return unauthorized();
  }
  const parsed = completeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  const db = await admin();
  const { data, error } = await db
    .from("withdrawals")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("status", "pending")
    .select("id");
  if (error !== null) {
    return Response.json({ error: "Database error" }, { status: 500 });
  }
  if (data.length === 0) {
    return Response.json({ error: "Not found or already completed" }, { status: 404 });
  }
  return Response.json({ ok: true });
}

export async function handleDeposit(request: Request): Promise<Response> {
  if (!isAuthorized(request, true)) {
    return unauthorized();
  }
  const parsed = depositSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid body: need { username or ign, amount }" }, { status: 400 });
  }
  const db = await admin();
  const { data, error } = await db.rpc("credit_deposit", { _ign: parsed.data.ign, _amount: parsed.data.amount });
  if (error !== null) {
    return Response.json({ error: "Database error" }, { status: 500 });
  }
  return Response.json({ ok: true, balance: data });
}

export async function handleVerifyPost(request: Request): Promise<Response> {
  if (!isAuthorized(request, true)) {
    return unauthorized();
  }
  const parsed = verifyPostSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid body: need { username or ign, amount (100-999) }" }, { status: 400 });
  }
  const db = await admin();
  const { data, error } = await db.rpc("record_verification", {
    _ign: parsed.data.ign,
    _amount: parsed.data.amount,
  });
  if (error !== null) {
    return Response.json({ error: "Database error" }, { status: 500 });
  }
  return Response.json({ ok: true, id: data });
}

export async function handleVerifyGet(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawIgn = url.searchParams.get("ign") ?? "";
  const rawAmount = url.searchParams.get("amount") ?? "";
  const amountNumber = /^\d{3}$/u.test(rawAmount) ? Number(rawAmount) : Number.NaN;
  const parsed = verifySchema.safeParse({ ign: rawIgn, amount: amountNumber });
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid query: need ign and amount (100-999)" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  const db = await admin();
  const { data, error } = await db.rpc("check_verification", {
    _ign: parsed.data.ign,
    _amount: parsed.data.amount,
  });
  if (error !== null) {
    return Response.json({ error: "Database error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
  const match = data?.[0];
  if (match === undefined) {
    return Response.json({ success: false }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
  const { createPlayerSession } = await import("./player-session.server");
  const token = await createPlayerSession(db, match.ign);
  if (token === null) {
    return Response.json({ error: "Database error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(
    { success: true, token, player: { ign: match.ign, balance: Number(match.balance) } },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}