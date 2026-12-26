"use client";

import { useCallback, useRef, useState } from "react";
import type { AuxEvent, LiveBall, LiveScoreboard, Match, MatchSummary } from "@krikbuzz/shared";
import type { MatchStreamInfo } from "@/lib/live-match";
import { applyLiveBall, applyMatchStatus } from "@/lib/live-match";
import LiveBallStrip from "./live-ball-strip";
import MatchAiPanel from "./match-ai-panel";
import MatchScorecard from "./match-scorecard";
import type { ScorecardInnings } from "@/lib/scorecard";
import { useMatchEvents } from "@/lib/use-match-events";
import MatchCard from "./match-card";

interface Props {
  initialMatch: Match;
  stream: MatchStreamInfo;
  websocketUrl: string;
  initialInnings: ScorecardInnings[];
  initialDeliveries: LiveBall[];
  initialSummaries: MatchSummary[];
  teamNames: Record<string, string>;
  matchStatus: "scheduled" | "live" | "paused" | "completed" | "abandoned";
}

function teamForInnings(stream: MatchStreamInfo, number: number) {
  return number === 1
    ? stream.battingFirstTeamId
    : stream.battingFirstTeamId === stream.homeTeamId
      ? stream.awayTeamId
      : stream.homeTeamId;
}

function emptyScoreboard(target: number | null): LiveScoreboard {
  return {
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    overs: "0.0",
    runRate: 0,
    target,
    freeHit: false,
  };
}

function emptyInnings(stream: MatchStreamInfo, number: number, target: number | null) {
  const battingTeamId = teamForInnings(stream, number);
  return {
    number,
    battingTeamId,
    bowlingTeamId: battingTeamId === stream.homeTeamId ? stream.awayTeamId : stream.homeTeamId,
    scoreboard: emptyScoreboard(target),
    complete: false,
  };
}

export default function LiveMatchCard({
  initialMatch,
  stream,
  websocketUrl,
  initialInnings,
  initialDeliveries,
  initialSummaries,
  teamNames: initialTeamNames,
  matchStatus,
}: Props) {
  const [match, setMatch] = useState(initialMatch);
  const [latestSeq, setLatestSeq] = useState(stream.since);
  const lastBallSeq = useRef(stream.since);
  const streamRef = useRef(stream);
  const [innings, setInnings] = useState(initialInnings);
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [summaries, setSummaries] = useState(initialSummaries);
  const [teamNames, setTeamNames] = useState(initialTeamNames);
  const [status, setStatus] = useState(matchStatus);
  const [selectedInnings, setSelectedInnings] = useState(initialMatch.currentInnings ?? 1);
  const pendingCommentary = useRef(new Map<number, string>());

  const onBall = useCallback((ball: LiveBall) => {
    const commentary = pendingCommentary.current.get(ball.seq);
    pendingCommentary.current.delete(ball.seq);
    const deliveredBall = commentary ? { ...ball, commentary } : ball;
    const previousStream = streamRef.current;
    const cycleChanged = ball.cycle !== previousStream.cycle;
    if (cycleChanged || ball.matchResult) setStatus(ball.matchResult ? "completed" : "live");
    if (cycleChanged) {
      streamRef.current = {
        ...streamRef.current,
        cycle: ball.cycle,
        ...(ball.homeTeamId ? { homeTeamId: ball.homeTeamId } : {}),
        ...(ball.awayTeamId ? { awayTeamId: ball.awayTeamId } : {}),
        ...(ball.battingFirstTeamId ? { battingFirstTeamId: ball.battingFirstTeamId } : {}),
      };
      if (ball.homeTeam && ball.awayTeam) {
        setTeamNames({
          [ball.homeTeam.id]: ball.homeTeam.name,
          [ball.awayTeam.id]: ball.awayTeam.name,
        });
      }
    }
    setMatch((current) => {
      const next = applyLiveBall(current, previousStream, ball);
      return commentary ? { ...next, liveMessage: commentary } : next;
    });
    const nextInnings = ball.inningsEnded && ball.innings === 1 ? 2 : ball.innings;
    setInnings((current) => {
      const base = cycleChanged ? [] : current;
      const battingTeamId = teamForInnings(streamRef.current, ball.innings);
      const updated = {
        number: ball.innings,
        battingTeamId,
        bowlingTeamId:
          battingTeamId === streamRef.current.homeTeamId
            ? streamRef.current.awayTeamId
            : streamRef.current.homeTeamId,
        scoreboard: ball.scoreboard,
        complete: ball.inningsEnded,
      };
      const existing = base.some((entry) => entry.number === ball.innings);
      const result = existing
        ? base.map((entry) => (entry.number === ball.innings ? updated : entry))
        : [...base, updated];
      if (ball.inningsEnded && ball.innings === 1) {
        const target = ball.scoreboard.runs + 1;
        if (!result.some((entry) => entry.number === 2)) {
          result.push(emptyInnings(streamRef.current, 2, target));
        }
      }
      return result.sort((left, right) => left.number - right.number);
    });
    setDeliveries((current) => {
      const cycleBalls = current.filter((entry) => entry.cycle === ball.cycle);
      if (cycleBalls.some((entry) => entry.seq === ball.seq)) {
        return cycleBalls.map((entry) =>
          entry.seq === ball.seq
            ? { ...entry, commentary: deliveredBall.commentary ?? entry.commentary }
            : entry,
        );
      }
      return [...cycleBalls, deliveredBall].sort((left, right) => left.seq - right.seq);
    });
    setSelectedInnings(nextInnings);
    setLatestSeq(ball.seq);
    lastBallSeq.current = ball.seq;
  }, []);

  const onAux = useCallback((event: AuxEvent) => {
    if (event.type === "match-status") {
      const previousCycle = streamRef.current.cycle;
      const cycleChanged = event.cycle !== undefined && event.cycle !== previousCycle;
      streamRef.current = {
        ...streamRef.current,
        ...(event.cycle !== undefined ? { cycle: event.cycle } : {}),
        ...(event.homeTeamId ? { homeTeamId: event.homeTeamId } : {}),
        ...(event.awayTeamId ? { awayTeamId: event.awayTeamId } : {}),
        ...(event.battingFirstTeamId ? { battingFirstTeamId: event.battingFirstTeamId } : {}),
      };
      if (event.homeTeam && event.awayTeam) {
        setTeamNames({
          [event.homeTeam.id]: event.homeTeam.name,
          [event.awayTeam.id]: event.awayTeam.name,
        });
      }
      setMatch((current) => applyMatchStatus(current, event, cycleChanged));
      setStatus(event.status);
      if (cycleChanged) {
        const number = event.currentInnings ?? 1;
        setInnings([emptyInnings(streamRef.current, number, null)]);
        setDeliveries([]);
        setSummaries([]);
        setSelectedInnings(number);
      }
    } else if (event.type === "commentary") {
      setDeliveries((current) =>
        current.map((ball) =>
          ball.seq === event.seq ? { ...ball, commentary: event.commentary } : ball,
        ),
      );
      if (event.seq === lastBallSeq.current) {
        setMatch((current) => ({ ...current, liveMessage: event.commentary }));
      } else if (event.seq > lastBallSeq.current) {
        pendingCommentary.current.set(event.seq, event.commentary);
        if (pendingCommentary.current.size > 50)
          pendingCommentary.current.delete(pendingCommentary.current.keys().next().value!);
      }
    } else if (event.type === "summary" && event.cycle === streamRef.current.cycle) {
      setSummaries((current) => [
        ...current.filter(
          (summary) => summary.cycle !== event.cycle || summary.innings !== event.innings,
        ),
        event,
      ]);
    }
  }, []);

  useMatchEvents([stream], websocketUrl, onBall, onAux);

  return (
    <div>
      <div className="sticky top-[88px] z-30 -mx-4 bg-slate-50 px-4 pb-2 pt-1 dark:bg-zinc-950 sm:top-[92px] sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-0">
        <MatchCard match={match} detailBasePath={null} />
      </div>
      <div className="pt-3">
        <LiveBallStrip
          deliveries={deliveries}
          innings={innings}
          currentInnings={match.currentInnings ?? 1}
          teamNames={teamNames}
        />
      </div>
      <MatchAiPanel matchId={stream.matchId} summaries={summaries} />
      <MatchScorecard
        innings={innings}
        deliveries={deliveries}
        teamNames={teamNames}
        currentInnings={match.currentInnings ?? 1}
        selectedInnings={selectedInnings}
        onSelectInnings={setSelectedInnings}
        status={status}
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {latestSeq > stream.since
          ? `Updated through delivery ${latestSeq}`
          : "Waiting for live updates"}
      </p>
    </div>
  );
}
