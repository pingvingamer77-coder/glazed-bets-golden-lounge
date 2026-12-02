import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/deposit")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleDeposit } = await import("@/lib/bot-api.server");
        return handleDeposit(request);
      },
    },
  },
});