import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/withdrawals/complete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleComplete } = await import("@/lib/bot-api.server");
        return handleComplete(request);
      },
    },
  },
});