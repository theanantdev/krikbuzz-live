import MatchList from "@/components/matches/match-list";
import { matchGroups } from "@/data/matches";

import { groupMatches } from "@/lib/group-matches";
export default function MatchesPage() {
  const matches = matchGroups.flatMap((group) => group.matches);
  const sortedGroups = groupMatches(matches);
  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <MatchList groups={sortedGroups} />
      </section>
    </main>
  );
}
