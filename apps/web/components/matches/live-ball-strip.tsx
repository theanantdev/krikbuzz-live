"use client";

import { useEffect, useRef } from "react";
import type { LiveBall } from "@krikbuzz/shared";
import { deliveryDescription, deliveryLabel, formatOvers } from "@/lib/scorecard";
import type { ScorecardInnings } from "@/lib/scorecard";

interface Props {
  deliveries: LiveBall[];
  innings: ScorecardInnings[];
  currentInnings: number;
  teamNames: Record<string, string>;
}

function recentOvers(deliveries: LiveBall[], currentInnings: number) {
  const currentBalls = deliveries.filter((ball) => ball.innings === currentInnings);
  const inningsNumber = currentBalls.length > 0 ? currentInnings : deliveries.at(-1)?.innings;
  const balls = deliveries
    .filter((ball) => ball.innings === inningsNumber)
    .sort((left, right) => left.seq - right.seq);
  const grouped = new Map<number, LiveBall[]>();

  for (const ball of balls) {
    const over = grouped.get(ball.over) ?? [];
    over.push(ball);
    grouped.set(ball.over, over);
  }

  return { inningsNumber, overs: [...grouped.entries()].slice(-5), latestBall: balls.at(-1) };
}

export default function LiveBallStrip({ deliveries, innings, currentInnings, teamNames }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const { inningsNumber, overs: recent, latestBall } = recentOvers(deliveries, currentInnings);
  const latestSeq = deliveries.at(-1)?.seq;
  const battingTeamId = innings.find((entry) => entry.number === inningsNumber)?.battingTeamId;

  useEffect(() => {
    if (latestSeq !== undefined && scroller.current) {
      scroller.current.scrollLeft = scroller.current.scrollWidth;
    }
  }, [latestSeq]);

  return (
    <section className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-3 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold">Live ball-by-ball</h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            {battingTeamId ? teamNames[battingTeamId] : "Latest 5 overs"}
            {recent.length > 0 ? ` · ${recent.length} overs` : ""}
          </p>
        </div>
        {latestBall && (
          <p className="text-sm font-semibold tabular-nums" aria-live="polite" aria-atomic="true">
            {latestBall.scoreboard.runs}/{latestBall.scoreboard.wickets}
            <span className="ml-2 text-xs font-normal text-slate-500 dark:text-zinc-400">
              {formatOvers(latestBall.scoreboard.legalBalls)} ov
            </span>
          </p>
        )}
      </header>

      {recent.length === 0 ? (
        <p className="px-4 pb-4 text-xs text-slate-500 dark:text-zinc-400">
          Waiting for the first delivery.
        </p>
      ) : (
        <div
          ref={scroller}
          role="region"
          aria-label="Recent ball-by-ball updates, last five overs"
          tabIndex={0}
          className="flex snap-x gap-2 overflow-x-auto px-4 pb-3 sm:px-5"
        >
          {recent.map(([overNumber, overBalls]) => (
            <section
              key={`${overBalls[0]?.cycle}-${overBalls[0]?.innings}-${overNumber}`}
              aria-label={`Over ${overNumber}, ${overBalls.reduce((sum, ball) => sum + ball.runs, 0)} runs`}
              className="min-w-44 shrink-0 snap-start rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-zinc-950 sm:min-w-48"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold">Over {overNumber}</h3>
                <span className="text-xs text-slate-500 dark:text-zinc-400">
                  {overBalls.reduce((sum, ball) => sum + ball.runs, 0)} runs
                </span>
              </div>
              <ol className="flex min-h-8 items-center gap-1.5">
                {overBalls.map((ball) => (
                  <li key={ball.seq}>
                    <span
                      title={`${ball.over}.${ball.ball}: ${deliveryDescription(ball)}`}
                      aria-label={`${ball.over}.${ball.ball}: ${deliveryDescription(ball)}`}
                      className={`flex size-8 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                        ball.wicket
                          ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                          : ball.runsOffBat === 4 || ball.runsOffBat === 6
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-white text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
                      }`}
                    >
                      {deliveryLabel(ball)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
