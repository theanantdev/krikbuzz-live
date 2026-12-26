import type { Match } from "@krikbuzz/shared";

type ApiMatchStatus = "scheduled" | "live" | "paused" | "completed" | "abandoned";

export interface ApiMatchRecord {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  battingFirstTeamId: string;
  currentInnings: number;
  lastSeq: number;
  cycle: number;
  status: ApiMatchStatus;
  scheduledAt: string;
  result: {
    winnerTeamId: string | null;
    message: string;
  } | null;
  homeTeam: {
    id: string;
    name: string;
  };
  awayTeam: {
    id: string;
    name: string;
  };
  scoreboard: {
    runs: number;
    wickets: number;
    overs: string;
    target: number | null;
  };
}

export interface MatchesResponse {
  matches: ApiMatchRecord[];
}

const teamFlags: Record<string, string> = {
  AFG: "",
  AUS: "🇦🇺",
  BAN: "🇧🇩",
  ENG: "🏴",
  IND: "🇮🇳",
  NZ: "🇳🇿",
  PAK: "🇵🇰",
  SA: "🇿🇦",
  SL: "🇱🇰",
  THA: "🇹🇭",
  UZB: "🇺🇿",
  WI: "🌴",
};

export function teamFlagFor(teamId: string) {
  return teamFlags[teamId] ?? "";
}

const statusMap = {
  scheduled: "upcoming",
  live: "live",
  paused: "delayed",
  completed: "completed",
  abandoned: "completed",
} as const satisfies Record<ApiMatchStatus, Match["status"]>;

const matchDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kolkata",
});

function displayTeam(
  team: ApiMatchRecord["homeTeam"] | ApiMatchRecord["awayTeam"],
  record: ApiMatchRecord,
  currentBattingTeamId: string,
) {
  const isCurrentBattingTeam = team.id === currentBattingTeamId;
  const previousInningsScore =
    !isCurrentBattingTeam && record.scoreboard.target !== null
      ? String(record.scoreboard.target - 1)
      : "";

  return {
    name: team.name,
    flag: teamFlagFor(team.id),
    score: isCurrentBattingTeam
      ? `${record.scoreboard.runs}/${record.scoreboard.wickets}`
      : previousInningsScore,
    ...(isCurrentBattingTeam ? { overs: record.scoreboard.overs } : {}),
  };
}

export function mapApiMatches(records: ApiMatchRecord[]): Match[] {
  return records.map((record): Match => {
    const currentBattingTeamId =
      record.currentInnings === 1
        ? record.battingFirstTeamId
        : record.battingFirstTeamId === record.homeTeamId
          ? record.awayTeamId
          : record.homeTeamId;

    const teams = [record.homeTeam, record.awayTeam] as const;
    const winner = teams.find((team) => team.id === record.result?.winnerTeamId)?.name;
    const battingTeam = teams.find((team) => team.id === currentBattingTeamId)?.name;

    return {
      id: record.id,
      format: "",
      series: "",
      date: matchDate.format(new Date(record.scheduledAt)),
      startTime: record.scheduledAt,
      status: statusMap[record.status],
      currentInnings: record.currentInnings,
      ...(battingTeam ? { battingTeam } : {}),
      ...(record.result ? { result: record.result.message } : {}),
      ...(winner ? { winner } : {}),
      teams: [
        displayTeam(record.homeTeam, record, currentBattingTeamId),
        displayTeam(record.awayTeam, record, currentBattingTeamId),
      ],
    };
  });
}
