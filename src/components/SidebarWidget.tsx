import { MessageSquare, Brain, Send, Timer } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactElement } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TRIVIA_SECONDS = 30;
const questions: Array<{ q: string; a: string }> = [
  { q: "Unscramble: TCEOHRS", a: "torches" },
  { q: "100 - 67 = ?", a: "33" },
  { q: "Unscramble: NUTDO", a: "donut" },
  { q: "12 × 8 = ?", a: "96" },
  { q: "Unscramble: PERCERE", a: "creeper" },
  { q: "250 + 175 = ?", a: "425" },
];

function Trivia(): ReactElement {
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(TRIVIA_SECONDS);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const current = questions[index % questions.length] ?? { q: "", a: "" };

  useEffect(() => {
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (left > 0) return;
    const id = window.setTimeout(() => next(), 1500);
    return () => window.clearTimeout(id);
  }, [left]);

  function next(): void {
    setIndex((i) => i + 1);
    setLeft(TRIVIA_SECONDS);
    setAnswer("");
    setFeedback(null);
  }

  function submit(e: FormEvent): void {
    e.preventDefault();
    if (left === 0 || answer.trim() === "") return;
    if (answer.trim().toLowerCase() === current.a) {
      setFeedback("correct");
      window.setTimeout(next, 1200);
    } else {
      setFeedback("wrong");
    }
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between text-sm font-extrabold text-muted-foreground">
        <span>Question #{index + 1}</span>
        <span className={`flex items-center gap-1 tabular-nums ${left <= 5 ? "text-destructive" : "text-secondary"}`}>
          <Timer className="size-4" /> {left}s
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-background">
        <div className="h-full rounded-full bg-neon transition-[width] duration-1000 ease-linear" style={{ width: `${(left / TRIVIA_SECONDS) * 100}%` }} />
      </div>
      <p className="rounded-xl bg-background/70 p-4 text-center text-lg font-black">{current.q}</p>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={answer}
          onChange={(e) => { setAnswer(e.target.value); setFeedback(null); }}
          disabled={left === 0}
          placeholder="Your answer"
          className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 font-bold outline-hidden focus:border-secondary"
        />
        <button type="submit" disabled={left === 0} className="rounded-xl bg-secondary px-4 font-black text-secondary-foreground disabled:opacity-50">Go</button>
      </form>
      <p className="min-h-5 text-center text-sm font-black" aria-live="polite">
        {feedback === "correct" && <span className="text-secondary">Correct!</span>}
        {feedback === "wrong" && <span className="text-destructive">Not quite, try again.</span>}
        {left === 0 && feedback !== "correct" && <span className="text-muted-foreground">Time's up! Answer: {current.a.toUpperCase()}</span>}
      </p>
    </div>
  );
}

function Chat(): ReactElement {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="grid flex-1 place-items-center rounded-xl bg-background/70 p-4 text-center text-sm font-bold text-muted-foreground">
        No messages yet.
      </div>
      <form onSubmit={(e) => e.preventDefault()} className="flex gap-2">
        <input disabled placeholder="Chat coming soon" className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 font-bold opacity-60" />
        <button type="submit" disabled aria-label="Send" className="rounded-xl bg-primary px-3 text-primary-foreground opacity-60"><Send className="size-4" /></button>
      </form>
    </div>
  );
}

export function SidebarWidget(): ReactElement {
  return (
    <aside className="rounded-2xl border border-border bg-card p-3 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
      <Tabs defaultValue="chat" className="flex h-full flex-col">
        <TabsList className="grid w-full grid-cols-2 rounded-xl bg-background/70">
          <TabsTrigger value="chat" className="gap-1.5 rounded-lg font-black"><MessageSquare className="size-4" />Chat</TabsTrigger>
          <TabsTrigger value="trivia" className="gap-1.5 rounded-lg font-black"><Brain className="size-4" />Trivia</TabsTrigger>
        </TabsList>
        <TabsContent value="chat" className="mt-3 min-h-80 flex-1"><Chat /></TabsContent>
        <TabsContent value="trivia" className="mt-3 flex-1"><Trivia /></TabsContent>
      </Tabs>
    </aside>
  );
}
