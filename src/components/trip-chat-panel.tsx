"use client";

import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ChevronDown, Loader2, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "Summarise Day 2 for my group chat",
  "What's the most expensive day?",
  "Draft a packing list",
] as const;

export function TripChatPanel({ shareToken }: { shareToken: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", body: { shareToken } }),
    [shareToken],
  );
  const { messages, sendMessage, status, error } = useChat({ transport });
  const busy = status === "submitted" || status === "streaming";

  function submit(form: React.FormEvent) {
    form.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    void sendMessage({ text });
  }

  function sendSuggestion(text: string) {
    if (busy) return;
    void sendMessage({ text });
  }

  return (
    <div className="rounded-2xl border bg-card shadow-sm print:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-4 text-left sm:px-5"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
          <MessageCircle className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Ask about this trip</span>
          <span className="block text-sm text-muted-foreground">
            Summaries, costs and packing lists — straight from the itinerary
          </span>
        </span>
        <ChevronDown
          className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open && (
        <div className="border-t px-4 py-4 sm:px-5">
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1" aria-live="polite">
            {messages.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ask for a day-by-day summary for your group chat, the priciest day, or a packing
                list based on the planned activities.
              </p>
            ) : (
              messages.map((message) => {
                const text = message.parts
                  .filter((part) => part.type === "text")
                  .map((part) => part.text)
                  .join("");
                if (!text) return null;
                const isUser = message.role === "user";
                return (
                  <div
                    key={message.id}
                    className={cn(
                      "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm",
                      isUser
                        ? "self-end rounded-br-sm bg-emerald-600 text-white"
                        : "self-start rounded-bl-sm bg-muted",
                    )}
                  >
                    {text}
                  </div>
                );
              })
            )}
            {busy && (
              <div className="flex items-center gap-2 self-start text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {status === "submitted" ? "Thinking…" : "Writing…"}
              </div>
            )}
          </div>

          {messages.length === 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendSuggestion(suggestion)}
                  className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              Chat is busy right now — please try again shortly.
            </p>
          )}

          <form onSubmit={submit} className="mt-4 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this trip…"
              aria-label="Chat message"
              className="flex-1 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
            />
            <Button
              type="submit"
              disabled={busy || !input.trim()}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Send className="size-4" aria-hidden />
              Send
            </Button>
          </form>

          <p className="mt-3 text-[11px] text-muted-foreground">
            Answers come from this trip&apos;s public itinerary. Free-tier AI — please don&apos;t
            share private details.
          </p>
        </div>
      )}
    </div>
  );
}
