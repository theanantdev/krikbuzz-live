import { Suspense } from "react";
import { notFound } from "next/navigation";
import LiveMatchCard from "@/components/matches/live-match-card";
import MatchChatPanel from "@/components/matches/match-chat-panel";
import { mapApiMatches, type MatchesResponse } from "@/actions/matches";
import { ApiFailure, api } from "@/lib/api.server";
import { getApiWebSocketUrl } from "@/lib/api-config";
import type { ChatMessage, LiveBall, MatchSummary } from "@krikbuzz/shared";
import type { ScorecardInnings } from "@/lib/scorecard";

type MatchDetailResponse = {
  match: MatchesResponse["matches"][number] & { innings: ScorecardInnings[] };
};

interface MatchDetailPageProps {
  params: Promise<{ matchId: string }>;
}

async function MatchData({ params }: MatchDetailPageProps) {
  const { matchId } = await params;
  let response: MatchDetailResponse;
  let messages: ChatMessage[];
  let deliveries: LiveBall[];
  let summaries: MatchSummary[];

  try {
    const [matchResponse, chatResponse] = await Promise.all([
      api<MatchDetailResponse>(`/matches/${encodeURIComponent(matchId)}`, {}, false),
      api<{ messages: ChatMessage[] }>(`/matches/${encodeURIComponent(matchId)}/chat`, {}, false),
    ]);
    response = matchResponse;
    messages = chatResponse.messages;
    const [ballsResponse, summariesResponse] = await Promise.all([
      api<{ balls: LiveBall[] }>(
        `/matches/${encodeURIComponent(matchId)}/balls?since=0&cycle=${response.match.cycle}`,
        {},
        false,
      ),
      api<{ summaries: MatchSummary[] }>(
        `/matches/${encodeURIComponent(matchId)}/summaries?cycle=${response.match.cycle}`,
        {},
        false,
      ),
    ]);
    deliveries = ballsResponse.balls;
    summaries = summariesResponse.summaries;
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
  const teamNames = {
    [response.match.homeTeamId]: response.match.homeTeam.name,
    [response.match.awayTeamId]: response.match.awayTeam.name,
  };

  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <section className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-5 px-4 pb-[320px] pt-3 sm:px-6 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] lg:gap-6 lg:pb-8">
        <LiveMatchCard
          key={matchId}
          initialMatch={match}
          stream={stream}
          websocketUrl={getApiWebSocketUrl()}
          initialInnings={response.match.innings}
          initialDeliveries={deliveries}
          initialSummaries={summaries}
          teamNames={teamNames}
          matchStatus={response.match.status}
        />
        <MatchChatPanel
          key={matchId}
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
