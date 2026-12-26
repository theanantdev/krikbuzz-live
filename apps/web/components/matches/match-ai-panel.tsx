"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { MatchSummary } from "@krikbuzz/shared";
import { askMatch } from "@/actions/ask";

interface Props {
  matchId: string;
  summaries: MatchSummary[];
}

interface Answer {
  question: string;
  answer: string;
}

const suggestions = ["Who is the top scorer?", "What is the current score?", "How many wickets?"];

export default function MatchAiPanel({ matchId, summaries }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [activeView, setActiveView] = useState<"ask" | "summary">("ask");
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedQuestion = question.trim();
    if (asking || submittedQuestion.length < 2) return;
    setAsking(true);
    setError("");
    try {
      const result = await askMatch(matchId, submittedQuestion);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setAnswers((current) =>
        [...current, { question: submittedQuestion, answer: result.answer }].slice(-3),
      );
      setQuestion("");
    } catch {
      setError("Unable to reach Ask the match. Please try again.");
    } finally {
      setAsking(false);
    }
  }

  return (
    <>
      <div className="my-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          Ask about the match or view its AI summary.
        </p>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            setActiveView("ask");
            setOpen(true);
          }}
          className="min-h-11 rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white shadow-sm hover:bg-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
        >
          Ask AI
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="match-ai-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) setOpen(false);
        }}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border-0 bg-transparent p-0 text-slate-900 backdrop:bg-black/60 dark:text-zinc-100"
      >
        <div className="flex max-h-[85dvh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 dark:border-zinc-800 sm:px-6">
            <div>
              <h2 id="match-ai-title" className="text-lg font-semibold">
                AI match center
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                Answers and highlights use recorded match data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI match center"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-lg hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              ×
            </button>
          </header>

          <div
            role="group"
            aria-label="AI match features"
            className="flex shrink-0 gap-2 px-4 pt-4 sm:px-6"
          >
            <button
              type="button"
              aria-pressed={activeView === "ask"}
              onClick={() => setActiveView("ask")}
              className={`min-h-10 rounded-lg px-3 text-sm font-medium ${
                activeView === "ask"
                  ? "bg-violet-700 text-white"
                  : "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
              }`}
            >
              Ask the match
            </button>
            <button
              type="button"
              aria-pressed={activeView === "summary"}
              onClick={() => setActiveView("summary")}
              className={`min-h-10 rounded-lg px-3 text-sm font-medium ${
                activeView === "summary"
                  ? "bg-violet-700 text-white"
                  : "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
              }`}
            >
              Innings summary
            </button>
          </div>

          <div className="min-h-0 overflow-y-auto px-4 pb-5 pt-4 sm:px-6">
            {activeView === "ask" ? (
              <section aria-label="Ask a match question">
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  Ask about recorded statistics. Unsupported questions receive an honest refusal.
                </p>
                {answers.length === 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setQuestion(suggestion)}
                        className="min-h-9 rounded-full border border-slate-200 px-3 text-xs text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
                <ol aria-live="polite" className="mt-3 space-y-3">
                  {answers.map((entry, index) => (
                    <li
                      key={`${index}-${entry.question}`}
                      className="rounded-lg bg-slate-50 p-3 dark:bg-zinc-950"
                    >
                      <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                        {entry.question}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed">{entry.answer}</p>
                    </li>
                  ))}
                </ol>
                <form onSubmit={submit} className="mt-4 flex gap-2">
                  <label className="sr-only" htmlFor="match-ai-question">
                    Ask a question about this match
                  </label>
                  <input
                    id="match-ai-question"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    maxLength={300}
                    minLength={2}
                    placeholder="Ask about this match..."
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 text-sm dark:border-zinc-700"
                  />
                  <button
                    type="submit"
                    disabled={asking || question.trim().length < 2}
                    className="min-h-11 shrink-0 rounded-lg bg-violet-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {asking ? "Asking..." : "Ask"}
                  </button>
                </form>
                {error && (
                  <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}
              </section>
            ) : (
              <section aria-label="AI innings summary">
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  Highlights are selected from verified innings statistics.
                </p>
                {summaries.length === 0 ? (
                  <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-500 dark:bg-zinc-950 dark:text-zinc-400">
                    Three highlights will appear here when an innings ends.
                  </p>
                ) : (
                  <div className="mt-4 space-y-5">
                    {[...summaries]
                      .sort((left, right) => left.innings - right.innings)
                      .map((summary) => (
                        <div key={`${summary.cycle}-${summary.innings}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold">Innings {summary.innings}</h3>
                            <span className="text-xs text-slate-500 dark:text-zinc-400">
                              {summary.source === "llm" ? "AI-selected" : "Data fallback"}
                            </span>
                          </div>
                          <ol className="mt-2 list-inside list-decimal space-y-2 text-sm text-slate-700 dark:text-zinc-300">
                            {summary.highlights.map((highlight, index) => (
                              <li key={`${summary.innings}-${index}`}>{highlight}</li>
                            ))}
                          </ol>
                        </div>
                      ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
