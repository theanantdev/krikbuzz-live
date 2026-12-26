import type { AuxEvent, LiveBall } from "@krikbuzz/shared";
import type { Match } from "@krikbuzz/shared";

export interface MatchStreamInfo {
  matchId: string;
  since: number;
  cycle: number;
  homeTeamId: string;
  awayTeamId: string;
  battingFirstTeamId: string;
}

export function applyLiveBall(match: Match, stream: MatchStreamInfo, ball: LiveBall): Match {
  const battingTeamId =
    ball.innings === 1
      ? stream.battingFirstTeamId
      : stream.battingFirstTeamId === stream.homeTeamId
        ? stream.awayTeamId
        : stream.homeTeamId;
  const battingTeamIndex = battingTeamId === stream.homeTeamId ? 0 : 1;
  const scoreboard = ball.scoreboard;
  const teams = match.teams.map((team, index) => {
    if (index === battingTeamIndex) {
      return {
        ...team,
        score: `${scoreboard.runs}/${scoreboard.wickets}`,
        overs: scoreboard.overs,
      };
    }
    if (ball.innings === 2 && scoreboard.target !== null) {
      return { ...team, score: String(scoreboard.target - 1) };
    }
    return team;
  }) as Match["teams"];

  return {
    ...match,
    status: "live",
    currentInnings: ball.innings,
    battingTeam:
      ball.inningsEnded && ball.innings === 1 ? undefined : match.teams[battingTeamIndex]?.name,
    teams,
    result: ball.matchResult?.message ?? match.result,
    liveMessage:
      ball.commentary ??
      `${ball.over}.${ball.ball} · ${ball.runs} run${ball.runs === 1 ? "" : "s"}`,
  };
}

export function applyMatchStatus(
  match: Match,
  status: Extract<AuxEvent, { type: "match-status" }>["status"],
): Match {
  const mapped = {
    scheduled: "upcoming",
    live: "live",
    paused: "delayed",
    completed: "completed",
    abandoned: "completed",
  } as const;
  return { ...match, status: mapped[status] };
}
