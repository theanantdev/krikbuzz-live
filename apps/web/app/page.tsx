import { Suspense } from "react";
import LiveMatchList from "@/components/matches/live-match-list";
import { mapApiMatches, type MatchesResponse } from "@/actions/matches";
import { api } from "@/lib/api.server";
import { groupMatches } from "@/lib/group-matches";
import { getApiWebSocketUrl } from "@/lib/api-config";

async function MatchesData() {
  const { matches: records } = await api<MatchesResponse>("/matches", {}, false);
  const sortedGroups = groupMatches(mapApiMatches(records));

  return (
    <LiveMatchList groups={sortedGroups} records={records} websocketUrl={getApiWebSocketUrl()} />
  );
}

export default function MatchesPage() {
  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <Suspense
          fallback={
            <p className="py-20 text-center text-sm text-slate-500 dark:text-zinc-400">
              Loading matches...
            </p>
          }
        >
          <MatchesData />
        </Suspense>
      </section>
    </main>
  );
}
