import type { Match } from "@krikbuzz/shared";

export default function MatchStatus({ match }: { match: Match }) {
  switch (match.status) {
    case "live":
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-red-500">
          <span className="size-2 animate-pulse rounded-full bg-red-500" />
          LIVE
        </span>
      );

    case "upcoming":
      return <span className="text-xs font-medium text-blue-600 dark:text-blue-400">Upcoming</span>;

    case "delayed":
      return <span className="text-xs font-medium text-amber-500">Delayed</span>;

    case "completed":
      return <span className="text-xs text-slate-500 dark:text-zinc-400">Completed</span>;
  }
}
