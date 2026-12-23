import type { MatchGroup } from "@krikbuzz/shared";

// Mock data for UI development.

export const matchGroups: MatchGroup[] = [
  {
    date: "Today",
    matches: [
      {
        id: "1",
        format: "T20 2 of 3",
        series: "IND leads 1-0",
        date: "26 Dec",
        startTime: "2026-12-26T14:00:00+05:30",
        venue: "Wankhede Stadium, Mumbai",
        status: "live",
        currentInnings: 2,
        battingTeam: "Australia",
        teams: [
          {
            name: "India",
            flag: "🇮🇳",
            score: "186/5",
            overs: "20",
          },
          {
            name: "Australia",
            flag: "🇦🇺",
            score: "142/4",
            overs: "16.2",
          },
        ],
        liveMessage: "AUS need 45 runs in 22 balls",
      },
      {
        id: "2",
        format: "Test 3 of 4",
        series: "NZ leads 1-0",
        date: "26–30 Dec",
        startTime: "2026-12-26T09:30:00+05:30",
        venue: "Basin Reserve, Wellington",
        status: "delayed",
        currentInnings: 1,
        battingTeam: "New Zealand",
        teams: [
          {
            name: "New Zealand",
            flag: "🇳🇿",
            score: "124/3",
            overs: "36.2",
          },
          {
            name: "England",
            flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
            score: "",
          },
        ],
        result: "Rain delay — Day 1, Session 2",
      },
      {
        id: "3",
        format: "ODI 1 of 3",
        series: "PAK vs SA",
        date: "26 Dec",
        startTime: "2026-12-26T19:00:00+05:30",
        venue: "National Stadium, Karachi",
        status: "upcoming",
        teams: [
          {
            name: "Pakistan",
            flag: "🇵🇰",
            score: "",
          },
          {
            name: "South Africa",
            flag: "🇿🇦",
            score: "",
          },
        ],
      },
    ],
  },
  {
    date: "Tomorrow",
    matches: [
      {
        id: "4",
        format: "T20 3 of 3",
        series: "IND leads 2-0",
        date: "27 Dec",
        startTime: "2026-12-27T19:00:00+05:30",
        venue: "Eden Gardens, Kolkata",
        status: "upcoming",
        teams: [
          {
            name: "India",
            flag: "🇮🇳",
            score: "",
          },
          {
            name: "Sri Lanka",
            flag: "🇱🇰",
            score: "",
          },
        ],
      },
      {
        id: "5",
        format: "ODI 2 of 3",
        series: "BAN vs WI",
        date: "27 Dec",
        startTime: "2026-12-27T13:30:00+05:30",
        venue: "Sher-e-Bangla National Stadium, Dhaka",
        status: "upcoming",
        teams: [
          {
            name: "Bangladesh",
            flag: "🇧🇩",
            score: "",
          },
          {
            name: "West Indies",
            flag: "🌴",
            score: "",
          },
        ],
      },
    ],
  },
  {
    date: "Yesterday",
    matches: [
      {
        id: "6",
        format: "T20 3 of 4",
        series: "THA leads 3-0",
        date: "25 Dec",
        startTime: "2026-12-25T10:00:00+05:30",
        status: "completed",
        winner: "Thailand",
        teams: [
          {
            name: "Thailand",
            flag: "🇹🇭",
            score: "138/7",
            overs: "20",
          },
          {
            name: "Uzbekistan",
            flag: "🇺🇿",
            score: "61",
            overs: "16.5",
          },
        ],
        result: "THA won by 77 runs",
      },
      {
        id: "7",
        format: "T20 4 of 4",
        series: "THA wins 4-0",
        date: "25 Dec",
        startTime: "2026-12-25T14:00:00+05:30",
        status: "completed",
        winner: "Thailand",
        teams: [
          {
            name: "Uzbekistan",
            flag: "🇺🇿",
            score: "130/3",
            overs: "20",
          },
          {
            name: "Thailand",
            flag: "🇹🇭",
            score: "133/5",
            overs: "14.2",
          },
        ],
        result: "THA won by 5 wickets (34 balls left)",
      },
    ],
  },
  {
    date: "Thu, 24 Dec",
    matches: [
      {
        id: "8",
        format: "T20 2 of 3",
        series: "IND leads 2-0",
        date: "24 Dec",
        startTime: "2026-12-24T19:00:00+05:30",
        status: "completed",
        winner: "India",
        teams: [
          {
            name: "India",
            flag: "🇮🇳",
            score: "191/8",
            overs: "20",
          },
          {
            name: "Sri Lanka",
            flag: "🇱🇰",
            score: "161/7",
            overs: "20",
          },
        ],
        result: "IND won by 30 runs",
      },
    ],
  },
];
