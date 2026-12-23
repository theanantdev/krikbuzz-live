import type { Match, MatchGroup } from "@krikbuzz/shared";

export function groupMatches(matches: Match[]): MatchGroup[] {
  const sorted = [...matches].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
  );

  const groups = new Map<string, MatchGroup>();

  const formatter = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  for (const match of sorted) {
    const date = formatter.format(new Date(match.startTime));

    if (!groups.has(date)) {
      groups.set(date, { date, matches: [] });
    }

    groups.get(date)!.matches.push(match);
  }

  return Array.from(groups.values());
}
