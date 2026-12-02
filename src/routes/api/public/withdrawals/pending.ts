import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/withdrawals/pending")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { handlePending } = await import("@/lib/bot-api.server");
        return handlePending(request);
      },
    },
  },
});