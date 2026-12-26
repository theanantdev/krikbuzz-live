"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  IconArrowLeft,
  IconBolt,
  IconCloudRain,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconSettings,
  IconStopwatch,
} from "@tabler/icons-react";
import { controlAdminMatch, simulateAdminDelivery } from "@/actions/admin-matches";
import { useMatchEvents } from "@/lib/use-match-events";
import {
  ballOutcomes,
  type AdminBall,
  type AdminMatch,
  type BallOutcome,
  type MatchControlInput,
} from "@/lib/admin-match-types";
import MatchActionModal, { type MatchAction } from "./match-action-modal";

interface Props {
  match: AdminMatch;
  balls: AdminBall[];
  websocketUrl: string;
}

const buttonClass =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
const outcomeLabels: Record<BallOutcome, string> = {
  dot: "Dot ball",
  "1": "1 run",
  "2": "2 runs",
  "3": "3 runs",
  "4": "Four",
  "6": "Six",
  wicket: "Wicket",
  wide: "Wide",
  no_ball: "No ball",
};
const terminalStatuses = new Set(["completed", "abandoned"]);

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function AdminMatchDashboard({
  match: initialMatch,
  balls: initialBalls,
  websocketUrl,
}: Props) {
  const [match, setMatch] = useState(initialMatch);
  const [balls, setBalls] = useState(initialBalls);
  const [selectedOutcome, setSelectedOutcome] = useState<BallOutcome>("dot");
  const [duration, setDuration] = useState(initialMatch.ballDurationMs);
  const [action, setAction] = useState<MatchAction | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const cursor = useRef(initialMatch.lastSeq);
  const pendingCommentary = useRef(new Map<number, string>());

  const isTerminal = terminalStatuses.has(match.status);
  const currentInning = match.innings.find((inning) => inning.number === match.currentInnings);
  const currentBattingTeam = currentInning
    ? [match.homeTeam, match.awayTeam].find((team) => team.id === currentInning.battingTeamId)
    : undefined;
  const scheduledLabel = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(match.scheduledAt));

  const onBall = useCallback((ball: import("@krikbuzz/shared").LiveBall) => {
    const commentary = pendingCommentary.current.get(ball.seq);
    pendingCommentary.current.delete(ball.seq);
    const adminBall: AdminBall = { ...ball, commentary: commentary ?? ball.commentary };
    cursor.current = ball.seq;
    setBalls((current) =>
      [...current.filter((entry) => entry.seq !== adminBall.seq), adminBall]
        .sort((a, b) => a.seq - b.seq)
        .slice(-30),
    );
    setMatch((current) => {
      const currentEntry = current.innings.find((entry) => entry.number === ball.innings);
      const battingTeamId =
        ball.innings === 1
          ? current.battingFirstTeamId
          : current.battingFirstTeamId === current.homeTeamId
            ? current.awayTeamId
            : current.homeTeamId;
      const bowlingTeamId =
        battingTeamId === current.homeTeamId ? current.awayTeamId : current.homeTeamId;
      const currentEntryData = {
        number: ball.innings,
        battingTeamId: currentEntry?.battingTeamId ?? battingTeamId,
        bowlingTeamId: currentEntry?.bowlingTeamId ?? bowlingTeamId,
        scoreboard: ball.scoreboard,
        complete: ball.inningsEnded,
      };
      let innings = [
        ...current.innings.filter((entry) => entry.number !== ball.innings),
        currentEntryData,
      ].sort((a, b) => a.number - b.number);
      let currentInnings = ball.innings;
      let scoreboard = ball.scoreboard;
      if (ball.inningsEnded && ball.innings === 1) {
        currentInnings = 2;
        scoreboard = {
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          overs: "0.0",
          runRate: 0,
          target: ball.scoreboard.runs + 1,
          freeHit: false,
        };
        const nextEntry = innings.find((entry) => entry.number === 2);
        if (!nextEntry) {
          innings = [
            ...innings,
            {
              number: 2,
              battingTeamId: bowlingTeamId,
              bowlingTeamId: battingTeamId,
              scoreboard,
              complete: false,
            },
          ];
        }
      }
      return {
        ...current,
        lastSeq: ball.seq,
        currentInnings,
        scoreboard,
        innings,
        status: ball.matchResult ? "completed" : "live",
        result: ball.matchResult ?? current.result,
      };
    });
  }, []);

  const onAux = useCallback((event: import("@krikbuzz/shared").AuxEvent) => {
    if (event.type === "match-status") {
      setMatch((current) => ({ ...current, status: event.status }));
    } else if (event.type === "commentary") {
      if (event.seq > cursor.current) {
        pendingCommentary.current.set(event.seq, event.commentary);
      } else {
        setBalls((current) =>
          current.map((ball) =>
            ball.seq === event.seq ? { ...ball, commentary: event.commentary } : ball,
          ),
        );
      }
    }
  }, []);

  useMatchEvents(
    [{ matchId: initialMatch.id, since: initialMatch.lastSeq }],
    websocketUrl,
    onBall,
    onAux,
  );

  async function runControl(input: MatchControlInput) {
    setIsPending(true);
    setFeedback(null);
    try {
      const result = await controlAdminMatch(match.id, input);
      setFeedback({ success: result.success, message: result.message });
      if (result.success && input.action === "set-duration") {
        setMatch((current) => ({ ...current, ballDurationMs: input.ballDurationMs }));
      }
    } catch (error) {
      setFeedback({ success: false, message: getErrorMessage(error, "The match action failed.") });
    } finally {
      setIsPending(false);
    }
  }

  async function runSimulation() {
    setIsPending(true);
    setFeedback(null);
    try {
      const result = await simulateAdminDelivery(match.id, selectedOutcome);
      setFeedback({ success: result.success, message: result.message });
    } catch (error) {
      setFeedback({
        success: false,
        message: getErrorMessage(error, "The delivery action failed."),
      });
    } finally {
      setIsPending(false);
    }
  }

  function confirmAction(reason: string) {
    const selectedAction = action;
    setAction(null);
    if (selectedAction) void runControl({ action: selectedAction, message: reason });
  }

  const scoreFor = (teamId: string) => {
    const inning = match.innings.find((entry) => entry.battingTeamId === teamId);
    if (inning) return `${inning.scoreboard.runs}/${inning.scoreboard.wickets}`;
    return match.status === "scheduled" ? "Not started" : "Yet to bat";
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-12 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center gap-3 px-4">
          <Link
            href="/admin"
            aria-label="Back to match dashboard"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-zinc-800"
          >
            <IconArrowLeft size={20} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {match.homeTeam.name} vs {match.awayTeam.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
              Scheduled {scheduledLabel}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize dark:bg-zinc-800">
            {match.status}
          </span>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-4 px-4 pt-4 sm:gap-6 sm:pt-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              {currentInning && currentBattingTeam
                ? `Innings ${currentInning.number} · ${currentBattingTeam.name} batting`
                : match.status === "scheduled"
                  ? "Scheduled match"
                  : "Match score"}
            </p>
            {match.status === "live" && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-red-600">
                <span className="size-2 animate-pulse rounded-full bg-red-600" />
                LIVE
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {[match.homeTeam, match.awayTeam].map((team) => {
              const isBatting = currentInning?.battingTeamId === team.id;
              return (
                <div
                  key={team.id}
                  className={`min-w-0 rounded-xl border p-4 ${
                    isBatting
                      ? "border-emerald-500/50 bg-emerald-50 dark:bg-emerald-500/5"
                      : "border-slate-200 dark:border-zinc-800"
                  }`}
                >
                  <p className="truncate text-sm font-medium">{team.name}</p>
                  <p className="mt-2 text-2xl font-bold tabular-nums">{scoreFor(team.id)}</p>
                  {isBatting && (
                    <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">Batting</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
          <h2 className="font-semibold">Match controls</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {match.status === "scheduled" && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => void runControl({ action: "start" })}
                className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-700`}
              >
                <IconPlayerPlay size={18} />
                Start
              </button>
            )}
            {match.status === "live" && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => void runControl({ action: "pause" })}
                className={`${buttonClass} bg-amber-500 text-white hover:bg-amber-600`}
              >
                <IconPlayerPause size={18} />
                Pause
              </button>
            )}
            {match.status === "paused" && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => void runControl({ action: "resume" })}
                className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-700`}
              >
                <IconPlayerPlay size={18} />
                Resume
              </button>
            )}
            {!isTerminal && (
              <>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setAction("end")}
                  className={`${buttonClass} border border-slate-200 dark:border-zinc-700`}
                >
                  End match
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setAction("abandon")}
                  className={`${buttonClass} border border-red-200 text-red-700 dark:border-red-900 dark:text-red-400`}
                >
                  <IconCloudRain size={18} />
                  Abandon
                </button>
              </>
            )}
          </div>

          {!isTerminal && (
            <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 dark:border-zinc-800 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className="grid gap-2 text-sm font-medium">
                <span className="flex items-center gap-2">
                  <IconStopwatch size={18} />
                  Ball interval ({(duration / 1000).toFixed(1)} sec)
                </span>
                <input
                  type="range"
                  min={100}
                  max={60000}
                  step={100}
                  value={duration}
                  disabled={isPending}
                  onChange={(event) => setDuration(Number(event.target.value))}
                  className="min-h-12 w-full accent-emerald-600"
                />
              </label>
              <button
                type="button"
                disabled={isPending || duration === match.ballDurationMs}
                onClick={() =>
                  void runControl({ action: "set-duration", ballDurationMs: duration })
                }
                className={`${buttonClass} border border-slate-200 dark:border-zinc-700`}
              >
                <IconSettings size={18} />
                Save interval
              </button>
            </div>
          )}
        </section>

        {!isTerminal && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            <h2 className="font-semibold">Delivery controls</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              Queue the selected outcome for the next ball, or deliver it immediately.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <label className="grid gap-2 text-sm font-medium">
                Delivery outcome
                <select
                  value={selectedOutcome}
                  onChange={(event) => setSelectedOutcome(event.target.value as BallOutcome)}
                  disabled={isPending}
                  className="min-h-12 rounded-xl border border-slate-200 bg-white px-4 text-base dark:border-zinc-700 dark:bg-zinc-950"
                >
                  {ballOutcomes.map((outcome) => (
                    <option key={outcome} value={outcome}>
                      {outcomeLabels[outcome]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={isPending || (match.status !== "live" && match.status !== "paused")}
                onClick={() => void runControl({ action: "next-ball", outcome: selectedOutcome })}
                className={`${buttonClass} border border-slate-200 dark:border-zinc-700`}
              >
                <IconRefresh size={18} />
                Queue next ball
              </button>
              <button
                type="button"
                disabled={isPending || match.status !== "live"}
                onClick={() => void runSimulation()}
                className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-700`}
              >
                <IconBolt size={18} />
                Deliver now
              </button>
            </div>
          </section>
        )}

        {feedback && (
          <p
            role={feedback.success ? "status" : "alert"}
            className={`rounded-xl border p-4 text-sm ${
              feedback.success
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-500/10 dark:text-red-300"
            }`}
          >
            {feedback.message}
          </p>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Recent deliveries</h2>
            <span className="text-xs text-slate-500 dark:text-zinc-400">Live updates</span>
          </div>
          {balls.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-zinc-400">
              No deliveries recorded yet.
            </p>
          ) : (
            <ol className="mt-3 divide-y divide-slate-100 dark:divide-zinc-800">
              {[...balls].reverse().map((ball) => (
                <li key={ball.seq} className="flex min-w-0 items-center gap-3 py-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold tabular-nums dark:bg-zinc-800">
                    {ball.over}.{ball.ball}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {ball.batterName} <span className="font-normal text-slate-500">to</span>{" "}
                      {ball.bowlerName}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                      {ball.commentary ?? `${outcomeLabels[ball.outcome]} · ${ball.runs} runs`}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-zinc-800">
                    {outcomeLabels[ball.outcome]}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {action && (
        <MatchActionModal
          action={action}
          isPending={isPending}
          onClose={() => setAction(null)}
          onConfirm={confirmAction}
        />
      )}
    </main>
  );
}
