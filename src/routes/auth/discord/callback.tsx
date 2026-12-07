import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";
import { usePlayerAuth } from "@/components/MinecraftAuthModal";

export const Route = createFileRoute("/auth/discord/callback")({
  validateSearch: zodValidator(z.object({ code: z.string().optional() })),
  head: () => ({ meta: [
    { title: "Linking Discord — GlazedFlip" },
    { name: "description", content: "Link your Discord account to your GlazedFlip player profile." },
    { property: "og:title", content: "Linking Discord — GlazedFlip" },
    { property: "og:description", content: "Connect your Discord account to GlazedFlip." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: DiscordCallback,
});

type State = { kind: "loading" } | { kind: "done"; balance: number } | { kind: "error"; message: string };

function readStoredIgn(): string | null {
  try {
    const raw = window.localStorage.getItem("glazedbets_player");
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as { ign?: unknown };
    return typeof parsed.ign === "string" ? parsed.ign : null;
  } catch {
    return null;
  }
}

function DiscordCallback(): ReactElement {
  const { code } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { setBalance, setDiscordLinked } = usePlayerAuth();
  const [state, setState] = useState<State>({ kind: "loading" });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const ign = readStoredIgn();
    if (code === undefined) { setState({ kind: "error", message: "No Discord code found." }); return; }
    if (ign === null) { setState({ kind: "error", message: "Log in with your Minecraft account first." }); return; }
    void (async () => {
      try {
        const res = await fetch("/api/discord/link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, ign }),
        });
        const data = (await res.json().catch(() => ({}))) as { balance?: number; error?: string };
        if (!res.ok || typeof data.balance !== "number") {
          setState({ kind: "error", message: data.error ?? "Linking failed." });
          return;
        }
        setBalance(data.balance);
        setDiscordLinked(true);
        setState({ kind: "done", balance: data.balance });
        setTimeout(() => { void navigate({ to: "/" }); }, 2000);
      } catch {
        setState({ kind: "error", message: "Network error. Try again." });
      }
    })();
  }, [code, navigate, setBalance, setDiscordLinked]);

  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-border bg-card p-8 text-center">
        {state.kind === "loading" && <Loader2 className="size-12 animate-spin text-primary" />}
        {state.kind === "done" && <CheckCircle2 className="size-12 text-secondary" />}
        {state.kind === "error" && <XCircle className="size-12 text-destructive" />}
        <p className="text-xl font-black">
          {state.kind === "loading" ? "Linking Discord..." : state.kind === "done" ? "Successfully linked!" : state.message}
        </p>
        {state.kind === "done" && (
          <p className="font-black text-gold">New balance: {state.balance.toLocaleString("en-US")}</p>
        )}
      </div>
    </div>
  );
}
