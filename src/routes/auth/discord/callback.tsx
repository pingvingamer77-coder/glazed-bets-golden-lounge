import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useState, type ReactElement } from "react";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";

export const Route = createFileRoute("/auth/discord/callback")({
  validateSearch: zodValidator(z.object({ code: z.string().optional() })),
  head: () => ({ meta: [{ title: "Linking Discord — GlazedBets" }, { name: "robots", content: "noindex" }] }),
  component: DiscordCallback,
});

function DiscordCallback(): ReactElement {
  const { code } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Mock: real token exchange with `code` comes later.
    void code;
    let redirect: ReturnType<typeof setTimeout> | undefined;
    const t = setTimeout(() => {
      setDone(true);
      redirect = setTimeout(() => { void navigate({ to: "/" }); }, 1000);
    }, 2000);
    return () => { clearTimeout(t); if (redirect) clearTimeout(redirect); };
  }, [code, navigate]);

  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-border bg-card p-8 text-center">
        {done ? <CheckCircle2 className="size-12 text-secondary" /> : <Loader2 className="size-12 animate-spin text-primary" />}
        <p className="text-xl font-black">{done ? "Successfully linked!" : "Linking Discord..."}</p>
      </div>
    </div>
  );
}
