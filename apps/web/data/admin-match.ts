// data/admin-match.ts

export const mockMatches = [
  {
    id: "demo",
    format: "T20",
    venue: "Wankhede Stadium, Mumbai",
    homeTeam: {
      id: "AUS",
      name: "Australia",
      flag: "🇦🇺",
    },
    awayTeam: {
      id: "BAN",
      name: "Bangladesh",
      flag: "🇧🇩",
    },
    battingTeamId: "AUS",
    scoreboard: {
      runs: 96,
      wickets: 5,
      legalBalls: 72,
      target: null,
    },
    batting: [
      {
        name: "Travis Head",
        runs: 32,
        balls: 24,
        fours: 4,
        sixes: 1,
        status: "Out",
      },
      {
        name: "Mitchell Marsh",
        runs: 24,
        balls: 18,
        fours: 2,
        sixes: 1,
        status: "Out",
      },
      {
        name: "Glenn Maxwell",
        runs: 16,
        balls: 12,
        fours: 1,
        sixes: 1,
        status: "Batting",
      },
      {
        name: "Marcus Stoinis",
        runs: 12,
        balls: 10,
        fours: 1,
        sixes: 0,
        status: "Batting",
      },
    ],
    bowling: [
      {
        name: "Taskin Ahmed",
        overs: "3.0",
        maidens: 0,
        runs: 24,
        wickets: 2,
      },
      {
        name: "Mustafizur Rahman",
        overs: "3.0",
        maidens: 0,
        runs: 26,
        wickets: 1,
      },
      {
        name: "Shakib Al Hasan",
        overs: "4.0",
        maidens: 0,
        runs: 32,
        wickets: 2,
      },
    ],
  },
];

export type AdminMatch = (typeof mockMatches)[number];

export const mockChat = [
  {
    id: "1",
    name: "CricketFan",
    message: "Maxwell is looking dangerous today!",
    time: "10:32 AM",
  },
  {
    id: "2",
    name: "Rahul",
    message: "Waiting for another six.",
    time: "10:33 AM",
  },
  {
    id: "3",
    name: "Alex",
    message: "Bangladesh needs a wicket now.",
    time: "10:34 AM",
  },
];

export const mockLeaderboard = [
  { id: "1", name: "CricketKing", points: 1250 },
  { id: "2", name: "ViratFan18", points: 1120 },
  { id: "3", name: "MaxwellFan", points: 980 },
  { id: "4", name: "Rahul", points: 850 },
  { id: "5", name: "Alex", points: 720 },
];
