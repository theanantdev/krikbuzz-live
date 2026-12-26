import { Suspense } from "react";
import LiveMatchList from "@/components/matches/live-match-list";
import ScheduleMatchForm from "@/components/admin/schedule-match-form";
import { mapApiMatches, type MatchesResponse } from "@/actions/matches";
import { api } from "@/lib/api.server";
import { groupMatches } from "@/lib/group-matches";
import type { TeamOption } from "@/lib/admin-match-types";
import { getApiWebSocketUrl } from "@/lib/api-config";

async function MatchesData() {
  const [matchesResponse, teamsResponse] = await Promise.all([
    api<MatchesResponse>("/matches"),
    api<{ teams: Array<TeamOption & { players: unknown[] }> }>("/teams"),
  ]);
  const records = matchesResponse.matches;
  const sortedGroups = groupMatches(mapApiMatches(records));
  const teams = teamsResponse.teams.map(({ id, name }) => ({ id, name }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <ScheduleMatchForm teams={teams} />
      <LiveMatchList
        groups={sortedGroups}
        records={records}
        websocketUrl={getApiWebSocketUrl()}
        detailBasePath="/admin"
      />
    </div>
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
