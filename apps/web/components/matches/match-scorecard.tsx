"use client";

import type { LiveBall } from "@krikbuzz/shared";
import {
  buildScorecard,
  deliveryDescription,
  deliveryLabel,
  formatOvers,
  type ScorecardInnings,
} from "@/lib/scorecard";

interface Props {
  innings: ScorecardInnings[];
  deliveries: LiveBall[];
  teamNames: Record<string, string>;
  currentInnings: number;
  selectedInnings: number;
  onSelectInnings: (innings: number) => void;
  status: "scheduled" | "live" | "paused" | "completed" | "abandoned";
}

function overLabel(legalBalls: number) {
  return `${formatOvers(legalBalls)} ov`;
}

export default function MatchScorecard({
  innings,
  deliveries,
  teamNames,
  currentInnings,
  selectedInnings,
  onSelectInnings,
  status,
}: Props) {
  const activeInnings = innings.find((entry) => entry.number === selectedInnings) ?? innings.at(-1);
  const scorecard = activeInnings ? buildScorecard(activeInnings, deliveries) : null;

  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 dark:border-zinc-800 sm:px-6">
        <div>
          <h2 className="text-lg font-semibold">Full scorecard</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Ball-by-ball score and player figures
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
            status === "live"
              ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
              : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
        >
          {status === "live" ? "Live" : status === "completed" ? "Completed" : status}
        </span>
      </header>

      {innings.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-slate-500 dark:text-zinc-400">
          The scorecard will appear when the first innings begins.
        </p>
      ) : (
        <>
          <div
            aria-label="Innings scorecards"
            className="flex gap-2 overflow-x-auto border-b border-slate-200 px-4 py-3 dark:border-zinc-800 sm:px-6"
          >
            {innings.map((entry) => {
              const active = entry.number === activeInnings?.number;
              const name = teamNames[entry.battingTeamId] ?? `Innings ${entry.number}`;
              return (
                <button
                  key={entry.number}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectInnings(entry.number)}
                  className={`min-h-10 shrink-0 rounded-lg px-3 text-sm font-medium ${
                    active
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  {name}
                  {entry.number === currentInnings ? " · Live" : ""}
                </button>
              );
            })}
          </div>

          {activeInnings && scorecard && (
            <div className="space-y-6 p-4 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">
                    {teamNames[activeInnings.battingTeamId] ?? `Innings ${activeInnings.number}`}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                    {scorecard.complete ? "Innings complete" : "Batting innings"}
                    {activeInnings.scoreboard.target !== null &&
                      ` · Target ${activeInnings.scoreboard.target}`}
                  </p>
                </div>
                <div className="text-right" aria-live="polite" aria-atomic="true">
                  <p className="text-2xl font-bold tabular-nums">
                    {scorecard.scoreboard.runs}/{scorecard.scoreboard.wickets}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-zinc-400">
                    {overLabel(scorecard.scoreboard.legalBalls)} · RR{" "}
                    {scorecard.scoreboard.runRate.toFixed(2)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-semibold">Batting</h4>
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-zinc-950 dark:text-zinc-400">
                      <tr>
                        <th scope="col" className="px-3 py-2.5 font-medium">
                          Batter
                        </th>
                        <th scope="col" className="px-3 py-2.5 font-medium">
                          Dismissal
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">
                          R
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">
                          B
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">
                          4s
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">
                          6s
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">
                          SR
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {scorecard.batters.map((batter) => (
                        <tr key={batter.id}>
                          <th scope="row" className="px-3 py-2.5 font-medium">
                            {batter.name}
                          </th>
                          <td className="px-3 py-2.5 text-slate-500 dark:text-zinc-400">
                            {batter.out ? "out" : "not out"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                            {batter.runs}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{batter.balls}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{batter.fours}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{batter.sixes}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {batter.balls ? ((batter.runs * 100) / batter.balls).toFixed(1) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {scorecard.batters.length === 0 && (
                    <p className="px-3 py-5 text-sm text-slate-500 dark:text-zinc-400">
                      No deliveries recorded in this innings yet.
                    </p>
                  )}
                  <p className="border-t border-slate-200 px-3 py-2.5 text-sm dark:border-zinc-800">
                    <span className="font-medium">Extras</span> {scorecard.extras} (wd{" "}
                    {scorecard.wides}, nb {scorecard.noBalls})
                  </p>
                  <p className="border-t border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold dark:border-zinc-800 dark:bg-zinc-950">
                    Total {scorecard.scoreboard.runs}/{scorecard.scoreboard.wickets} (
                    {overLabel(scorecard.scoreboard.legalBalls)})
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-semibold">Bowling</h4>
                {scorecard.bowlers.length === 0 ? (
                  <p className="rounded-lg border border-slate-200 px-3 py-5 text-sm text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                    Bowling figures will appear after a delivery.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
                    <table className="w-full min-w-[600px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-zinc-950 dark:text-zinc-400">
                        <tr>
                          <th scope="col" className="px-3 py-2.5 font-medium">
                            Bowler
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right font-medium">
                            O
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right font-medium">
                            M
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right font-medium">
                            R
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right font-medium">
                            W
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right font-medium">
                            Wd
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right font-medium">
                            Nb
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right font-medium">
                            Econ
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {scorecard.bowlers.map((bowler) => (
                          <tr key={bowler.id}>
                            <th scope="row" className="px-3 py-2.5 font-medium">
                              {bowler.name}
                            </th>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {formatOvers(bowler.legalBalls)}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {bowler.maidens}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{bowler.runs}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {bowler.wickets}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{bowler.wides}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {bowler.noBalls}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {bowler.legalBalls
                                ? ((bowler.runs * 6) / bowler.legalBalls).toFixed(2)
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {scorecard.fallOfWickets.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-semibold">Fall of wickets</h4>
                  <p className="text-sm leading-7 text-slate-600 dark:text-zinc-300">
                    {scorecard.fallOfWickets
                      .map((wicket) => `${wicket.score} (${wicket.name}, ${wicket.over})`)
                      .join(" · ")}
                  </p>
                </div>
              )}

              <div>
                <h4 className="mb-2 text-sm font-semibold">Ball-by-ball</h4>
                {scorecard.overs.length === 0 ? (
                  <p className="rounded-lg border border-slate-200 px-3 py-5 text-sm text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                    Ball-by-ball updates will appear here.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[...scorecard.overs].reverse().map((over) => (
                      <section
                        key={over.number}
                        className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h5 className="text-sm font-semibold">Over {over.number}</h5>
                          <span className="text-xs text-slate-500 dark:text-zinc-400">
                            {over.runs} runs
                          </span>
                        </div>
                        <ol className="mt-2 flex flex-wrap gap-2">
                          {over.deliveries.map((ball) => (
                            <li key={ball.seq}>
                              <span
                                title={`${ball.over}.${ball.ball}: ${deliveryDescription(ball)}`}
                                aria-label={`${ball.over}.${ball.ball}: ${deliveryDescription(ball)}`}
                                className={`flex size-9 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                                  ball.wicket
                                    ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                                    : ball.runsOffBat === 4 || ball.runsOffBat === 6
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                      : "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
                                }`}
                              >
                                {deliveryLabel(ball)}
                              </span>
                            </li>
                          ))}
                        </ol>
                        <ul className="mt-2 space-y-1">
                          {over.deliveries.map((ball) => (
                            <li
                              key={`commentary-${ball.seq}`}
                              className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400"
                            >
                              <span className="mr-2 font-medium tabular-nums text-slate-700 dark:text-zinc-200">
                                {ball.over}.{ball.ball}
                              </span>
                              {ball.commentary ?? deliveryDescription(ball)}
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
