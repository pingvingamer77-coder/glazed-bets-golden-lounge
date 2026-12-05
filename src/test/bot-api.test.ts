import { afterEach, describe, expect, it, vi } from "vitest";
import { handleComplete, handleDeposit, handlePending, handleVerifyGet, handleVerifyPost } from "@/lib/bot-api.server";
import { formatCountdown, generateVerificationAmount, isValidMinecraftIgn } from "@/components/MinecraftAuthModal";

const originalBotApiKey = process.env["BOT_API_KEY"];
const { rpc, insert } = vi.hoisted(() => ({ rpc: vi.fn(), insert: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc, from: () => ({ insert }) } }));

afterEach(() => {
  rpc.mockReset();
  if (originalBotApiKey === undefined) {
    delete process.env["BOT_API_KEY"];
  } else {
    process.env["BOT_API_KEY"] = originalBotApiKey;
  }
});

describe("bot-api auth and input validation", () => {
  it("requires the exact Bearer header for verification and deposits", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    for (const headers of [
      { Authorization: "bearer test-secret-key" },
      { Authorization: "Bearer wrong-key", "x-api-key": "test-secret-key" },
      { "x-api-key": "test-secret-key" },
    ]) {
      for (const handler of [handleVerifyPost, handleDeposit]) {
        expect((await handler(new Request("http://localhost/api/public/verify", {
          method: "POST", headers, body: JSON.stringify({ username: "Steve", amount: 123 }),
        }))).status).toBe(401);
      }
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("accepts username and a numeric-string verification amount", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    rpc.mockResolvedValue({ data: "verification-id", error: null });
    const response = await handleVerifyPost(new Request("http://localhost/api/public/verify", {
      method: "POST", headers: { Authorization: "Bearer test-secret-key" },
      body: JSON.stringify({ username: "Steve", amount: "123" }),
    }));
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("record_verification", { _ign: "Steve", _amount: 123 });
  });

  it("accepts username for deposits and credits the validated amount", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    rpc.mockResolvedValue({ data: 500, error: null });
    const response = await handleDeposit(new Request("http://localhost/api/public/deposit", {
      method: "POST", headers: { Authorization: "Bearer test-secret-key" },
      body: JSON.stringify({ username: "Steve", amount: "500" }),
    }));
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("credit_deposit", { _ign: "Steve", _amount: 500 });
  });

  it("credits million-coin deposits and amounts above the former deposit cap", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    for (const amount of [1_000_000, 1_000_000_000_001, "10000000000001"]) {
      rpc.mockResolvedValueOnce({ data: Number(amount), error: null });
      const response = await handleDeposit(new Request("http://localhost/api/deposit", {
        method: "POST", headers: { Authorization: "Bearer test-secret-key" },
        body: JSON.stringify({ ign: "Steve", amount }),
      }));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, balance: Number(amount) });
      expect(rpc).toHaveBeenLastCalledWith("credit_deposit", { _ign: "Steve", _amount: Number(amount) });
    }
  });

  it("keeps verification amounts limited to 100 through 999", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    for (const amount of [100, 999, 99, 1000, 1_000_000]) {
      rpc.mockResolvedValueOnce({ data: "verification-id", error: null });
      const response = await handleVerifyPost(new Request("http://localhost/api/verify", {
        method: "POST", headers: { Authorization: "Bearer test-secret-key" },
        body: JSON.stringify({ ign: "Steve", amount }),
      }));
      expect(response.status).toBe(amount === 100 || amount === 999 ? 200 : 400);
    }
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("rejects malformed amounts and conflicting player names before any database write", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    for (const body of [
      { username: "Steve", amount: true },
      { username: "Steve", amount: "123.5" },
      { username: "Steve", amount: "123abc" },
      { username: "Steve", amount: 1000 },
      { username: "Steve", ign: "Alex", amount: 123 },
    ]) {
      expect((await handleVerifyPost(new Request("http://localhost/api/public/verify", {
        method: "POST", headers: { Authorization: "Bearer test-secret-key" }, body: JSON.stringify(body),
      }))).status).toBe(400);
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("polls only the exact generated code without requiring the bot header", async () => {
    rpc.mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [{ ign: "Steve", balance: 500 }], error: null });
    const miss = await handleVerifyGet(new Request("http://localhost/api/verify?ign=Steve&amount=124"));
    expect(await miss.json()).toEqual({ success: false });
    insert.mockResolvedValueOnce({ error: null });
    const response = await handleVerifyGet(new Request("http://localhost/api/verify?ign=Steve&amount=123"));
    const body = (await response.json()) as { success: boolean; token: string; player: unknown };
    expect(body.success).toBe(true);
    expect(body.player).toEqual({ ign: "Steve", balance: 500 });
    expect(body.token.length).toBeGreaterThanOrEqual(40);
    const stored = insert.mock.calls[0]?.[0] as { token_hash: string; ign: string };
    expect(stored.ign).toBe("Steve");
    expect(stored.token_hash).not.toBe(body.token);
    expect(rpc).toHaveBeenLastCalledWith("check_verification", { _ign: "Steve", _amount: 123 });
  });
  it("rejects unauthorized requests with 401 across all endpoints", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    const req = new Request("http://localhost/api/public/deposit", {
      method: "POST",
      headers: { Authorization: "Bearer wrong-key", "Content-Type": "application/json" },
      body: JSON.stringify({ ign: "Steve", amount: 100 }),
    });

    expect((await handleDeposit(req)).status).toBe(401);
    expect((await handlePending(new Request("http://localhost/api/public/withdrawals/pending"))).status).toBe(401);
    expect(
      (
        await handleComplete(
          new Request("http://localhost/api/public/withdrawals/complete", {
            method: "POST",
            headers: { "x-api-key": "wrong-key", "Content-Type": "application/json" },
            body: JSON.stringify({ id: "00000000-0000-4000-8000-000000000000" }),
          }),
        )
      ).status,
    ).toBe(401);
  });

  it("rejects invalid deposit and complete payloads with 400 when authorized", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    const badDeposit = await handleDeposit(
      new Request("http://localhost/api/public/deposit", {
        method: "POST",
        headers: { Authorization: "Bearer test-secret-key", "Content-Type": "application/json" },
        body: JSON.stringify({ ign: "x", amount: -50 }),
      }),
    );
    expect(badDeposit.status).toBe(400);

    const badComplete = await handleComplete(
      new Request("http://localhost/api/public/withdrawals/complete", {
        method: "POST",
        headers: { Authorization: "Bearer test-secret-key", "Content-Type": "application/json" },
        body: JSON.stringify({ id: "not-a-uuid" }),
      }),
    );
    expect(badComplete.status).toBe(400);
  });

  it("rejects unauthorized POST /api/verify and invalid payloads/queries", async () => {
    process.env["BOT_API_KEY"] = "test-secret-key";
    const unauthorizedVerify = await handleVerifyPost(
      new Request("http://localhost/api/verify", {
        method: "POST",
        headers: { Authorization: "Bearer wrong-key", "Content-Type": "application/json" },
        body: JSON.stringify({ ign: "Steve", amount: 500 }),
      }),
    );
    expect(unauthorizedVerify.status).toBe(401);

    const outOfRangePost = await handleVerifyPost(
      new Request("http://localhost/api/verify", {
        method: "POST",
        headers: { Authorization: "Bearer test-secret-key", "Content-Type": "application/json" },
        body: JSON.stringify({ ign: "Steve", amount: 99 }),
      }),
    );
    expect(outOfRangePost.status).toBe(400);

    const badQuery = await handleVerifyGet(new Request("http://localhost/api/verify?ign=Steve&amount=1000"));
    expect(badQuery.status).toBe(400);
  });

  it("validates Minecraft IGN rules, 100-999 random codes, and 5-minute countdown formatting", () => {
    expect(isValidMinecraftIgn("fxzy67")).toBe(true);
    expect(isValidMinecraftIgn("xX_Steve_Xx")).toBe(true);
    expect(isValidMinecraftIgn("ab")).toBe(false);
    expect(isValidMinecraftIgn("bad name")).toBe(false);
    for (let i = 0; i < 50; i += 1) {
      const code = generateVerificationAmount();
      expect(code).toBeGreaterThanOrEqual(100);
      expect(code).toBeLessThanOrEqual(999);
      expect(Number.isInteger(code)).toBe(true);
    }
    expect(formatCountdown(300)).toBe("5:00");
    expect(formatCountdown(65)).toBe("1:05");
    expect(formatCountdown(0)).toBe("0:00");
  });
});