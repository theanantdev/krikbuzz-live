import { getTeam } from "../teams/team.catalog";

export const outcomes = ["dot", "1", "2", "3", "4", "6", "wicket", "wide", "no_ball"] as const;
export type Outcome = (typeof outcomes)[number];
export const MAX_OVERS = 20;
export const MAX_WICKETS = 10;

export type InningsState = {
  runs: number;
  wickets: number;
  legalBalls: number;
  deliveriesInOver: number;
  striker: number;
  nonStriker: number;
  nextBatter: number;
  freeHit: boolean;
  complete: boolean;
};
export type Scoreboard = {
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  freeHit: boolean;
};
export type Delivery = {
  outcome: Outcome;
  runsOffBat: number;
  extras: number;
  runs: number;
  wicket: boolean;
  legal: boolean;
  over: number;
  ball: number;
  startsOver: boolean;
  endsOver: boolean;
  batterId: string;
  batterName: string;
  bowlerId: string;
  bowlerName: string;
  freeHit: boolean;
};

export function initialInnings(): InningsState {
  return {
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    deliveriesInOver: 0,
    striker: 0,
    nonStriker: 1,
    nextBatter: 2,
    freeHit: false,
    complete: false,
  };
}
export function scoreboard(state: InningsState, target: number | null): Scoreboard {
  return {
    runs: state.runs,
    wickets: state.wickets,
    legalBalls: state.legalBalls,
    overs: `${Math.floor(state.legalBalls / 6)}.${state.legalBalls % 6}`,
    runRate: state.legalBalls ? Number(((state.runs * 6) / state.legalBalls).toFixed(2)) : 0,
    target,
    freeHit: state.freeHit,
  };
}
export function randomOutcome(freeHit: boolean, random = Math.random): Outcome {
  const weighted: [Outcome, number][] = [
    ["dot", 28],
    ["1", 30],
    ["2", 12],
    ["3", 2],
    ["4", 13],
    ["6", 5],
    ["wicket", freeHit ? 0 : 6],
    ["wide", 3],
    ["no_ball", 1],
  ];
  let n = random() * weighted.reduce((s, [, w]) => s + w, 0);
  for (const [o, weight] of weighted) {
    n -= weight;
    if (n < 0) return o;
  }
  return "dot";
}

export function applyBall(
  previous: InningsState,
  outcome: Outcome,
  battingTeamId: string,
  bowlingTeamId: string,
  target: number | null,
): { state: InningsState; delivery: Delivery; scoreboard: Scoreboard } {
  if (previous.complete) throw new Error("Innings complete");
  if (previous.freeHit && outcome === "wicket")
    throw new Error("Bowled wicket not allowed on free hit");
  const state = { ...previous };
  const batter = getTeam(battingTeamId).players[previous.striker];
  // Five bowling options, alternating each over; four overs maximum each in a 20-over innings.
  const bowlers = getTeam(bowlingTeamId)
    .players.filter((p) => p.specialty === "bowler" || p.specialty === "all-rounder")
    .slice(0, 5);
  const bowler = bowlers[Math.floor(previous.legalBalls / 6) % bowlers.length];
  if (!batter || !bowler) throw new Error("Team roster does not have the required players");
  const legal = outcome !== "wide" && outcome !== "no_ball";
  const wicket = outcome === "wicket";
  const runsOffBat = legal && outcome !== "dot" && !wicket ? Number(outcome) : 0;
  const extras = legal ? 0 : 1;
  const runs = runsOffBat + extras;
  const startsOver = previous.deliveriesInOver === 0;
  const endsOver = legal && (previous.legalBalls + 1) % 6 === 0;
  const delivery: Delivery = {
    outcome,
    runsOffBat,
    extras,
    runs,
    wicket,
    legal,
    over: Math.floor(previous.legalBalls / 6) + 1,
    ball: (previous.legalBalls % 6) + 1,
    startsOver,
    endsOver,
    batterId: batter.id,
    batterName: batter.name,
    bowlerId: bowler.id,
    bowlerName: bowler.name,
    freeHit: previous.freeHit,
  };
  state.runs += runs;
  state.deliveriesInOver++;
  state.freeHit = outcome === "no_ball" || (!legal && previous.freeHit);
  if (legal) state.legalBalls++;
  if (wicket) {
    state.wickets++;
    if (state.wickets < MAX_WICKETS) state.striker = state.nextBatter++;
  } else if (runsOffBat % 2 === 1) {
    [state.striker, state.nonStriker] = [state.nonStriker, state.striker];
  }
  if (endsOver) {
    state.deliveriesInOver = 0;
    [state.striker, state.nonStriker] = [state.nonStriker, state.striker];
  }
  state.complete =
    state.legalBalls >= MAX_OVERS * 6 ||
    state.wickets >= MAX_WICKETS ||
    (target !== null && state.runs >= target);
  return { state, delivery, scoreboard: scoreboard(state, target) };
}
