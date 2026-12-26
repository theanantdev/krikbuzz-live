import { Suspense } from "react";
import { notFound } from "next/navigation";
import LiveMatchCard from "@/components/matches/live-match-card";
import MatchChatPanel from "@/components/matches/match-chat-panel";
import { mapApiMatches, type MatchesResponse } from "@/actions/matches";
import { ApiFailure, api } from "@/lib/api.server";
import { getApiWebSocketUrl } from "@/lib/api-config";
import type { ChatMessage } from "@krikbuzz/shared";

type MatchDetailResponse = {
  match: MatchesResponse["matches"][number];
};

interface MatchDetailPageProps {
  params: Promise<{ matchId: string }>;
}

async function MatchData({ params }: MatchDetailPageProps) {
  const { matchId } = await params;
  let response: MatchDetailResponse;
  let messages: ChatMessage[];

  try {
    const [matchResponse, chatResponse] = await Promise.all([
      api<MatchDetailResponse>(`/matches/${encodeURIComponent(matchId)}`, {}, false),
      api<{ messages: ChatMessage[] }>(`/matches/${encodeURIComponent(matchId)}/chat`, {}, false),
    ]);
    response = matchResponse;
    messages = chatResponse.messages;
  } catch (error) {
    if (error instanceof ApiFailure && (error.status === 404 || error.status === 422)) {
      notFound();
    }

    throw error;
  }

  const [match] = mapApiMatches([response.match]);
  if (!match) notFound();
  const stream = {
    matchId,
    since: response.match.lastSeq,
    cycle: response.match.cycle,
    homeTeamId: response.match.homeTeamId,
    awayTeamId: response.match.awayTeamId,
    battingFirstTeamId: response.match.battingFirstTeamId,
  };

  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <LiveMatchCard initialMatch={match} stream={stream} websocketUrl={getApiWebSocketUrl()} />
        <MatchChatPanel
          matchId={matchId}
          since={response.match.lastSeq}
          websocketUrl={getApiWebSocketUrl()}
          initialMessages={messages}
        />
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
