import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/verify")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { handleVerifyGet } = await import("@/lib/bot-api.server");
        return handleVerifyGet(request);
      },
      POST: async ({ request }) => {
        const { handleVerifyPost } = await import("@/lib/bot-api.server");
        return handleVerifyPost(request);
      },
    },
  },
});