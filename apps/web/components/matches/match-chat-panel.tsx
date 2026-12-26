"use client";

import { useCallback, useState, type FormEvent } from "react";
import type { AuxEvent, ChatMessage } from "@krikbuzz/shared";
import { sendMatchChat } from "@/actions/chat";
import { useMatchEvents } from "@/lib/use-match-events";

interface Props {
  matchId: string;
  since: number;
  websocketUrl: string;
  initialMessages: ChatMessage[];
}

function mergeMessages(current: ChatMessage[], incoming: ChatMessage) {
  const messages = new Map(current.map((message) => [message.id, message]));
  messages.set(incoming.id, incoming);
  return [...messages.values()]
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
    .slice(-50);
}

export default function MatchChatPanel({ matchId, since, websocketUrl, initialMessages }: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const onAux = useCallback((event: AuxEvent) => {
    if (event.type !== "chat") return;
    setMessages((current) => mergeMessages(current, event.message));
  }, []);
  const onBall = useCallback(() => {}, []);
  useMatchEvents([{ matchId, since }], websocketUrl, onBall, onAux);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !text.trim()) return;
    setSending(true);
    setError("");
    try {
      const result = await sendMatchChat(matchId, text);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setMessages((current) => mergeMessages(current, result.message));
      setText("");
    } catch {
      setError("Unable to send your message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="font-semibold">Fan chat</h2>
      <ol
        aria-label="Live fan chat"
        aria-live="polite"
        className="mt-3 max-h-72 space-y-3 overflow-y-auto"
      >
        {messages.length === 0 ? (
          <li className="py-5 text-center text-sm text-slate-500 dark:text-zinc-400">
            No messages yet. Start the conversation.
          </li>
        ) : (
          messages.map((message) => (
            <li key={message.id} className="text-sm">
              <span className="font-semibold">{message.name}</span>
              <span className="ml-2 break-words text-slate-700 dark:text-zinc-300">
                {message.text}
              </span>
            </li>
          ))
        )}
      </ol>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="match-chat-message">
          Chat message
        </label>
        <input
          id="match-chat-message"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={280}
          placeholder="Share your thoughts..."
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 text-sm dark:border-zinc-700"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="min-h-11 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </section>
  );
}
