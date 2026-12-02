import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/verify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleVerifyPost } = await import("@/lib/bot-api.server");
        return handleVerifyPost(request);
      },
    },
  },
});