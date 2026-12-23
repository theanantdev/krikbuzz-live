import type { MatchGroup } from "@krikbuzz/shared";
import MatchCard from "./match-card";

interface MatchListProps {
  groups: MatchGroup[];
  detailBasePath?: string;
}

export default function MatchList({ groups, detailBasePath }: MatchListProps) {
  if (!groups.length) {
    return (
      <div className="py-20 text-center text-sm text-slate-500 dark:text-zinc-400">
        No matches available.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.date}>
          <h2 className="mb-3 rounded-lg bg-slate-200/60 px-4 py-2.5 text-sm font-medium text-slate-700 dark:bg-zinc-800/80 dark:text-zinc-200">
            {group.date}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {group.matches.map((match) => (
              <MatchCard key={match.id} match={match} detailBasePath={detailBasePath} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
