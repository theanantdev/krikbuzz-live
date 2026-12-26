import type { AuxEvent, LiveBall } from "@krikbuzz/shared";
import type { Match } from "@krikbuzz/shared";
import { teamFlagFor } from "@/actions/matches";

export interface MatchStreamInfo {
  matchId: string;
  since: number;
  cycle: number;
  homeTeamId: string;
  awayTeamId: string;
  battingFirstTeamId: string;
}

export function applyLiveBall(match: Match, stream: MatchStreamInfo, ball: LiveBall): Match {
  const cycleChanged = ball.cycle !== stream.cycle;
  const effectiveStream =
    cycleChanged && ball.homeTeamId && ball.awayTeamId && ball.battingFirstTeamId
      ? {
          ...stream,
          homeTeamId: ball.homeTeamId,
          awayTeamId: ball.awayTeamId,
          battingFirstTeamId: ball.battingFirstTeamId,
        }
      : stream;
  const battingTeamId =
    ball.innings === 1
      ? effectiveStream.battingFirstTeamId
      : effectiveStream.battingFirstTeamId === effectiveStream.homeTeamId
        ? effectiveStream.awayTeamId
        : effectiveStream.homeTeamId;
  const battingTeamIndex = battingTeamId === effectiveStream.homeTeamId ? 0 : 1;
  const scoreboard = ball.scoreboard;
  const teams = match.teams.map((team, index) => {
    const details = index === 0 ? ball.homeTeam : ball.awayTeam;
    const cycleTeam = cycleChanged
      ? {
          ...team,
          ...(details ? { name: details.name, flag: teamFlagFor(details.id) } : {}),
          score: "0/0",
          overs: "0.0",
        }
      : team;
    if (index === battingTeamIndex) {
      return {
        ...cycleTeam,
        score: `${scoreboard.runs}/${scoreboard.wickets}`,
        overs: scoreboard.overs,
      };
    }
    if (ball.innings === 2 && scoreboard.target !== null) {
      return { ...cycleTeam, score: String(scoreboard.target - 1) };
    }
    return cycleTeam;
  }) as Match["teams"];

  return {
    ...match,
    status: ball.matchResult ? "completed" : "live",
    currentInnings: ball.inningsEnded && ball.innings === 1 ? 2 : ball.innings,
    battingTeam:
      ball.inningsEnded && ball.innings === 1 ? undefined : teams[battingTeamIndex]?.name,
    teams,
    result: ball.matchResult?.message ?? (cycleChanged ? undefined : match.result),
    liveMessage:
      ball.commentary ??
      `${ball.over}.${ball.ball} · ${ball.runs} run${ball.runs === 1 ? "" : "s"}`,
  };
}

export function applyMatchStatus(
  match: Match,
  event: Extract<AuxEvent, { type: "match-status" }>,
  cycleChanged = false,
): Match {
  const mapped = {
    scheduled: "upcoming",
    live: "live",
    paused: "delayed",
    completed: "completed",
    abandoned: "completed",
  } as const;
  const teams = match.teams.map((team, index) => {
    const details = index === 0 ? event.homeTeam : event.awayTeam;
    if (cycleChanged) {
      return {
        ...team,
        ...(details ? { name: details.name, flag: teamFlagFor(details.id) } : {}),
        score: "0/0",
        overs: "0.0",
      };
    }
    return details ? { ...team, name: details.name, flag: teamFlagFor(details.id) } : team;
  }) as Match["teams"];
  return {
    ...match,
    status: mapped[event.status],
    teams,
    ...(cycleChanged ? { result: undefined, battingTeam: undefined } : {}),
  };
}
