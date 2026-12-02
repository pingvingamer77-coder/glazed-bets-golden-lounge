import { afterEach, describe, expect, it } from "vitest";
import { handleComplete, handleDeposit, handlePending, handleVerifyGet, handleVerifyPost } from "@/lib/bot-api.server";
import { formatCountdown, generateVerificationAmount, isValidMinecraftIgn } from "@/components/MinecraftAuthModal";

const originalBotApiKey = process.env["BOT_API_KEY"];

afterEach(() => {
  if (originalBotApiKey === undefined) {
    delete process.env["BOT_API_KEY"];
  } else {
    process.env["BOT_API_KEY"] = originalBotApiKey;
  }
});

describe("bot-api auth and input validation", () => {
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
        headers: { "x-api-key": "test-secret-key", "Content-Type": "application/json" },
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