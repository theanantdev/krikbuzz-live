import { Suspense } from "react";
import { notFound } from "next/navigation";
import AdminMatchDashboard from "@/components/admin/admin-match-dashboard";
import { ApiFailure, api } from "@/lib/api.server";
import { getApiWebSocketUrl } from "@/lib/api-config";
import type { AdminBall, AdminMatch } from "@/lib/admin-match-types";

interface PageProps {
  params: Promise<{ matchId: string }>;
}

async function MatchData({ params }: PageProps) {
  const { matchId } = await params;
  let match: AdminMatch;
  let balls: AdminBall[];

  try {
    const matchResponse = await api<{ match: AdminMatch }>(
      `/matches/${encodeURIComponent(matchId)}`,
    );
    const since = Math.max(0, matchResponse.match.lastSeq - 30);
    const ballsResponse = await api<{ balls: AdminBall[] }>(
      `/matches/${encodeURIComponent(matchId)}/balls?since=${since}`,
    );
    match = matchResponse.match;
    balls = ballsResponse.balls;
  } catch (error) {
    if (error instanceof ApiFailure && error.status === 404) notFound();
    throw error;
  }

  return (
    <AdminMatchDashboard
      key={matchId}
      match={match}
      balls={balls}
      websocketUrl={getApiWebSocketUrl()}
    />
  );
}

export default async function AdminMatchPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <p className="min-h-dvh bg-slate-50 py-20 text-center text-sm text-slate-500 dark:bg-zinc-950 dark:text-zinc-400">
          Loading match controls...
        </p>
      }
    >
      <MatchData params={params} />
    </Suspense>
  );
}
