"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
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
  const messageList = useRef<HTMLOListElement>(null);
  const stayAtLatest = useRef(true);

  const onAux = useCallback((event: AuxEvent) => {
    if (event.type !== "chat") return;
    setMessages((current) => mergeMessages(current, event.message));
  }, []);
  const onBall = useCallback(() => {}, []);
  useMatchEvents([{ matchId, since }], websocketUrl, onBall, onAux);

  useEffect(() => {
    const list = messageList.current;
    if (list && stayAtLatest.current) list.scrollTop = list.scrollHeight;
  }, [messages]);

  function updateScrollPosition(element: HTMLOListElement) {
    stayAtLatest.current = element.scrollHeight - element.scrollTop - element.clientHeight < 40;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !text.trim()) return;
    stayAtLatest.current = true;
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
    <section className="fixed inset-x-3 bottom-0 z-40 mx-auto flex h-[36dvh] min-h-[230px] max-h-[320px] max-w-5xl flex-col rounded-t-2xl border border-slate-200 bg-white p-3 shadow-[0_-8px_32px_rgba(15,23,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900 sm:inset-x-4 sm:p-4 lg:sticky lg:inset-auto lg:top-4 lg:mx-0 lg:mt-0 lg:h-[calc(100dvh-7rem)] lg:min-h-0 lg:max-h-none lg:max-w-none lg:rounded-2xl lg:shadow-none">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Fan chat</h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Live with other fans</p>
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          Live
        </span>
      </header>
      <ol
        ref={messageList}
        aria-label="Live fan chat"
        aria-live="polite"
        onScroll={(event) => updateScrollPosition(event.currentTarget)}
        className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain"
      >
        {messages.length === 0 ? (
          <li className="py-5 text-center text-sm text-slate-500 dark:text-zinc-400">
            No messages yet. Start the conversation.
          </li>
        ) : (
          messages.map((message) => (
            <li key={message.id} className="text-sm leading-relaxed">
              <span className="font-semibold">{message.name}</span>
              <span className="ml-2 break-words text-slate-700 dark:text-zinc-300">
                {message.text}
              </span>
            </li>
          ))
        )}
      </ol>
      <form onSubmit={submit} className="mt-3 flex shrink-0 gap-2">
        <label className="sr-only" htmlFor="match-chat-message">
          Chat message
        </label>
        <input
          id="match-chat-message"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={280}
          placeholder="Message fans..."
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 text-sm dark:border-zinc-700"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="min-h-11 shrink-0 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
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
