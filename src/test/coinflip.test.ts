import { beforeEach, describe, expect, it, vi } from "vitest";
import { playCoinflip } from "@/lib/glazed.functions";

const { rpc, resolvePlayerSession } = vi.hoisted(() => ({ rpc: vi.fn(), resolvePlayerSession: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc } }));
vi.mock("@/lib/player-session.server", () => ({ resolvePlayerSession }));

beforeEach(() => {
  rpc.mockReset();
  resolvePlayerSession.mockReset();
});

describe("playCoinflip", () => {
  it("settles a 100-coin win at 1.96x and records the wager through the atomic database call", async () => {
    resolvePlayerSession.mockResolvedValue("Steve");
    rpc.mockResolvedValue({ data: [{ status: "ok", win: true, multiplier: 1.96, new_balance: 196 }], error: null });
    const result = await playCoinflip({ data: { ign: "Steve", token: "a-valid-session-token-with-length", betAmount: 100, choice: "heads" } });
    expect(result).toEqual({ win: true, multiplier: 1.96, newBalance: 196 });
    expect(rpc).toHaveBeenCalledWith("play_coinflip", { _ign: "Steve", _bet_amount: 100, _win: expect.any(Boolean) });
  });

  it("returns a loss with the deducted balance", async () => {
    resolvePlayerSession.mockResolvedValue("Steve");
    rpc.mockResolvedValue({ data: [{ status: "ok", win: false, multiplier: 1.96, new_balance: 900 }], error: null });
    const result = await playCoinflip({ data: { ign: "Steve", token: "a-valid-session-token-with-length", betAmount: 100, choice: "tails" } });
    expect(result).toEqual({ win: false, multiplier: 1.96, newBalance: 900 });
  });

  it("rejects an insufficient balance", async () => {
    resolvePlayerSession.mockResolvedValue("Steve");
    rpc.mockResolvedValue({ data: [{ status: "insufficient", win: false, multiplier: 1.96, new_balance: 50 }], error: null });
    await expect(playCoinflip({ data: { ign: "Steve", token: "a-valid-session-token-with-length", betAmount: 100, choice: "heads" } })).rejects.toThrow("Insufficient balance");
  });

  it("rejects missing, expired, and spoofed player sessions before settling", async () => {
    resolvePlayerSession.mockResolvedValueOnce(null).mockResolvedValueOnce("Steve");
    const base = { token: "a-valid-session-token-with-length", betAmount: 100, choice: "heads" as const };
    await expect(playCoinflip({ data: { ...base, ign: "Steve" } })).rejects.toThrow("login has expired");
    await expect(playCoinflip({ data: { ...base, ign: "Alex" } })).rejects.toThrow("login has expired");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects non-positive wagers", async () => {
    await expect(playCoinflip({ data: { ign: "Steve", token: "a-valid-session-token-with-length", betAmount: 0, choice: "heads" } })).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  });
});
