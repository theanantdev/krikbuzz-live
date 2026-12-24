"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { IconCalendarPlus, IconLoader2 } from "@tabler/icons-react";
import { scheduleAdminMatch } from "@/actions/admin-matches";
import type { TeamOption } from "@/lib/admin-match-types";

const fieldClass =
  "min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-base text-slate-900 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

export default function ScheduleMatchForm({ teams }: { teams: TeamOption[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [homeTeamId, setHomeTeamId] = useState(teams[0]?.id ?? "");
  const [awayTeamId, setAwayTeamId] = useState(teams[1]?.id ?? "");
  const [scheduledAt, setScheduledAt] = useState("");
  const [ballDurationMs, setBallDurationMs] = useState(2500);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (homeTeamId === awayTeamId) {
      setFeedback({ success: false, message: "Choose two different teams." });
      return;
    }

    const scheduledDate = new Date(scheduledAt);
    if (!scheduledAt || !Number.isFinite(scheduledDate.getTime())) {
      setFeedback({ success: false, message: "Choose a valid match date and time." });
      return;
    }

    startTransition(async () => {
      const result = await scheduleAdminMatch({
        homeTeamId,
        awayTeamId,
        scheduledAt: scheduledDate.toISOString(),
        ballDurationMs,
      });

      setFeedback(result);

      if (result.success) {
        if (result.matchId) {
          router.push(`/admin/${encodeURIComponent(result.matchId)}`);
        } else {
          router.refresh();
        }
      }
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
          <IconCalendarPlus size={22} />
        </span>
        <div>
          <h2 className="font-semibold">Schedule a match</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Set teams, start time, and simulation speed.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium">
          Home team
          <select
            required
            value={homeTeamId}
            onChange={(event) => setHomeTeamId(event.target.value)}
            className={fieldClass}
            disabled={isPending || teams.length < 2}
          >
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium">
          Away team
          <select
            required
            value={awayTeamId}
            onChange={(event) => setAwayTeamId(event.target.value)}
            className={fieldClass}
            disabled={isPending || teams.length < 2}
          >
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium">
          Start time
          <input
            required
            type="datetime-local"
            value={scheduledAt}
            onChange={(event) => setScheduledAt(event.target.value)}
            className={fieldClass}
            disabled={isPending}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium">
          Ball interval ({(ballDurationMs / 1000).toFixed(1)} sec)
          <input
            type="range"
            min={100}
            max={60000}
            step={100}
            value={ballDurationMs}
            onChange={(event) => setBallDurationMs(Number(event.target.value))}
            className="min-h-12 w-full accent-emerald-600"
            disabled={isPending}
          />
        </label>

        {feedback && (
          <p
            role={feedback.success ? "status" : "alert"}
            className={`text-sm sm:col-span-2 ${
              feedback.success ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"
            }`}
          >
            {feedback.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending || teams.length < 2}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 sm:justify-self-start"
        >
          {isPending ? (
            <IconLoader2 size={18} className="animate-spin" />
          ) : (
            <IconCalendarPlus size={18} />
          )}
          {isPending ? "Scheduling..." : "Schedule match"}
        </button>
      </form>

      {teams.length < 2 && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          At least two teams are required to schedule a match.
        </p>
      )}
    </section>
  );
}
