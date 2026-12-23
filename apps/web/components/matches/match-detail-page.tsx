import { Suspense } from "react";
import { notFound } from "next/navigation";
import MatchCard from "@/components/matches/match-card";
import { mapApiMatches, type MatchesResponse } from "@/actions/matches";
import { ApiFailure, api } from "@/lib/api.server";

type MatchDetailResponse = {
  match: MatchesResponse["matches"][number];
};

interface MatchDetailPageProps {
  params: Promise<{ matchId: string }>;
}

async function MatchData({ params }: MatchDetailPageProps) {
  const { matchId } = await params;
  let response: MatchDetailResponse;

  try {
    response = await api<MatchDetailResponse>(`/matches/${encodeURIComponent(matchId)}`, {}, false);
  } catch (error) {
    if (error instanceof ApiFailure && (error.status === 404 || error.status === 422)) {
      notFound();
    }

    throw error;
  }

  const [match] = mapApiMatches([response.match]);
  if (!match) notFound();

  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <MatchCard match={match} detailBasePath={null} />
      </section>
    </main>
  );
}

export default function MatchDetailPage(props: MatchDetailPageProps) {
  return (
    <Suspense
      fallback={
        <p className="py-20 text-center text-sm text-slate-500 dark:text-zinc-400">
          Loading match...
        </p>
      }
    >
      <MatchData params={props.params} />
    </Suspense>
  );
}
