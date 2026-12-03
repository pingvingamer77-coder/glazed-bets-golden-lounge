import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/discord/link")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleDiscordLink } = await import("@/lib/discord-link.server");
        return handleDiscordLink(request);
      },
    },
  },
});
