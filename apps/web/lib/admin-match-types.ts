export type AdminMatchStatus = "scheduled" | "live" | "paused" | "completed" | "abandoned";
export type BallOutcome = "dot" | "1" | "2" | "3" | "4" | "6" | "wicket" | "wide" | "no_ball";

export const ballOutcomes: BallOutcome[] = [
  "dot",
  "1",
  "2",
  "3",
  "4",
  "6",
  "wicket",
  "wide",
  "no_ball",
];

export interface AdminScoreboard {
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  freeHit: boolean;
}

export interface AdminMatch {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  battingFirstTeamId: string;
  currentInnings: number;
  lastSeq: number;
  ballDurationMs: number;
  status: AdminMatchStatus;
  scheduledAt: string;
  result: {
    kind: "win" | "tie" | "abandoned" | "ended";
    winnerTeamId: string | null;
    message: string;
  } | null;
  homeTeam: { id: string; name: string };
  awayTeam: { id: string; name: string };
  scoreboard: AdminScoreboard;
  innings: Array<{
    number: number;
    battingTeamId: string;
    bowlingTeamId: string;
    scoreboard: AdminScoreboard;
    complete: boolean;
  }>;
}

export interface AdminBall {
  id: string;
  seq: number;
  innings: number;
  over: number;
  ball: number;
  outcome: BallOutcome;
  runs: number;
  batterName: string;
  bowlerName: string;
  commentary: string | null;
  inningsEnded: boolean;
  scoreboard: AdminScoreboard;
  createdAt: string;
}

export interface TeamOption {
  id: string;
  name: string;
}

export type MatchControlInput =
  | { action: "start" }
  | { action: "pause" }
  | { action: "resume" }
  | { action: "end"; message: string }
  | { action: "abandon"; message: string }
  | { action: "set-duration"; ballDurationMs: number }
  | { action: "next-ball"; outcome: BallOutcome };

export interface ScheduleMatchInput {
  homeTeamId: string;
  awayTeamId: string;
  scheduledAt: string;
  ballDurationMs: number;
}
