export interface Team {
  name: string;
  flag: string;
  score: string;
  overs?: string;
}

export interface Match {
  id: string;
  format: string;
  series: string;
  date: string;
  startTime: string;
  teams: [Team, Team];
  status: "completed" | "live" | "upcoming" | "delayed";
  result?: string;
  winner?: string;
  venue?: string;
  currentInnings?: number;
  battingTeam?: string;
  liveMessage?: string;
}

export interface MatchGroup {
  date: string;
  matches: Match[];
}
