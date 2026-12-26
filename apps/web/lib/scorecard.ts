import type { LiveBall, LiveScoreboard } from "@krikbuzz/shared";

export interface ScorecardInnings {
  number: number;
  battingTeamId: string;
  bowlingTeamId: string;
  scoreboard: LiveScoreboard;
  complete: boolean;
}

export interface BatterFigures {
  id: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
}

export interface BowlerFigures {
  id: string;
  name: string;
  legalBalls: number;
  maidens: number;
  runs: number;
  wickets: number;
  wides: number;
  noBalls: number;
}

export function buildScorecard(innings: ScorecardInnings, deliveries: LiveBall[]) {
  const balls = deliveries
    .filter((ball) => ball.innings === innings.number)
    .sort((left, right) => left.seq - right.seq);
  const batters = new Map<string, BatterFigures>();
  const bowlers = new Map<string, BowlerFigures>();
  const overFigures = new Map<string, { runs: number; legalBalls: number; ended: boolean }>();
  let extras = 0;
  let wides = 0;
  let noBalls = 0;

  for (const ball of balls) {
    const batter = batters.get(ball.batterId) ?? {
      id: ball.batterId,
      name: ball.batterName,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
    };
    if (ball.outcome !== "wide") batter.balls += 1;
    batter.runs += ball.runsOffBat;
    if (ball.runsOffBat === 4) batter.fours += 1;
    if (ball.runsOffBat === 6) batter.sixes += 1;
    batter.out ||= ball.wicket;
    batters.set(ball.batterId, batter);

    const bowler = bowlers.get(ball.bowlerId) ?? {
      id: ball.bowlerId,
      name: ball.bowlerName,
      legalBalls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      wides: 0,
      noBalls: 0,
    };
    bowler.legalBalls += Number(ball.legal);
    bowler.runs += ball.runs;
    bowler.wickets += Number(ball.wicket);
    bowler.wides += Number(ball.outcome === "wide");
    bowler.noBalls += Number(ball.outcome === "no_ball");
    bowlers.set(ball.bowlerId, bowler);

    const overKey = `${ball.bowlerId}:${ball.over}`;
    const over = overFigures.get(overKey) ?? { runs: 0, legalBalls: 0, ended: false };
    over.runs += ball.runs;
    over.legalBalls += Number(ball.legal);
    over.ended ||= ball.endsOver;
    overFigures.set(overKey, over);

    extras += ball.extras;
    wides += Number(ball.outcome === "wide");
    noBalls += Number(ball.outcome === "no_ball");
  }

  for (const [key, over] of overFigures) {
    if (over.ended && over.legalBalls === 6 && over.runs === 0) {
      const bowlerId = key.slice(0, key.indexOf(":"));
      const bowler = bowlers.get(bowlerId);
      if (bowler) bowler.maidens += 1;
    }
  }

  return {
    scoreboard: innings.scoreboard,
    complete: innings.complete,
    deliveries: balls,
    batters: [...batters.values()],
    bowlers: [...bowlers.values()],
    extras,
    wides,
    noBalls,
    fallOfWickets: balls
      .filter((ball) => ball.wicket)
      .map((ball) => ({
        name: ball.batterName,
        score: `${ball.scoreboard.runs}/${ball.scoreboard.wickets}`,
        over: `${ball.over}.${ball.ball}`,
      })),
    overs: [...new Set(balls.map((ball) => ball.over))]
      .sort((left, right) => left - right)
      .map((over) => {
        const overBalls = balls.filter((ball) => ball.over === over);
        return {
          number: over,
          runs: overBalls.reduce((sum, ball) => sum + ball.runs, 0),
          deliveries: overBalls,
        };
      }),
  };
}

export function formatOvers(legalBalls: number) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

export function deliveryLabel(ball: LiveBall) {
  if (ball.wicket) return "W";
  if (ball.outcome === "wide") return ball.runs > 1 ? `Wd+${ball.runs - 1}` : "Wd";
  if (ball.outcome === "no_ball") return ball.runs > 1 ? `Nb+${ball.runs - 1}` : "Nb";
  if (ball.runs === 0) return "·";
  return String(ball.runs);
}

export function deliveryDescription(ball: LiveBall) {
  if (ball.wicket) return "Wicket";
  if (ball.outcome === "wide") return `${ball.runs} wide${ball.runs === 1 ? "" : "s"}`;
  if (ball.outcome === "no_ball") return `${ball.runs} no-ball run${ball.runs === 1 ? "" : "s"}`;
  if (ball.runs === 0) return "Dot ball";
  return `${ball.runs} run${ball.runs === 1 ? "" : "s"}`;
}
