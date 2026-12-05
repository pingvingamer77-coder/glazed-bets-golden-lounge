import { describe, expect, it } from "vitest";
import { resolvePlayerSession } from "@/lib/player-session.server";

function fakeDb(row: { ign: string } | null) {
  const chain = { select: () => chain, eq: () => chain, gt: () => chain, maybeSingle: async () => ({ data: row }) };
  return { from: () => chain } as never;
}

describe("player sessions", () => {
  it("returns the owner's name for a valid token", async () => {
    expect(await resolvePlayerSession(fakeDb({ ign: "Steve" }), "tok")).toBe("Steve");
  });
  it("rejects an unknown or expired token", async () => {
    expect(await resolvePlayerSession(fakeDb(null), "tok")).toBeNull();
  });
});
