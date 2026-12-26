"use client";

import { useCallback, useRef, useState } from "react";
import type { AuxEvent, LiveBall, Match } from "@krikbuzz/shared";
import type { MatchStreamInfo } from "@/lib/live-match";
import { applyLiveBall, applyMatchStatus } from "@/lib/live-match";
import { useMatchEvents } from "@/lib/use-match-events";
import MatchCard from "./match-card";

interface Props {
  initialMatch: Match;
  stream: MatchStreamInfo;
  websocketUrl: string;
}

export default function LiveMatchCard({ initialMatch, stream, websocketUrl }: Props) {
  const [match, setMatch] = useState(initialMatch);
  const [latestSeq, setLatestSeq] = useState(stream.since);
  const lastBallSeq = useRef(stream.since);
  const pendingCommentary = useRef(new Map<number, string>());

  const onBall = useCallback(
    (ball: LiveBall) => {
      const commentary = pendingCommentary.current.get(ball.seq);
      pendingCommentary.current.delete(ball.seq);
      setMatch((current) => {
        const next = applyLiveBall(current, stream, ball);
        return commentary ? { ...next, liveMessage: commentary } : next;
      });
      setLatestSeq(ball.seq);
      lastBallSeq.current = ball.seq;
    },
    [stream],
  );

  const onAux = useCallback((event: AuxEvent) => {
    if (event.type === "match-status") {
      setMatch((current) => applyMatchStatus(current, event.status));
    } else if (event.type === "commentary" && event.seq === lastBallSeq.current) {
      setMatch((current) => ({ ...current, liveMessage: event.commentary }));
    } else if (event.type === "commentary" && event.seq > lastBallSeq.current) {
      pendingCommentary.current.set(event.seq, event.commentary);
      if (pendingCommentary.current.size > 50)
        pendingCommentary.current.delete(pendingCommentary.current.keys().next().value!);
    }
  }, []);

  useMatchEvents([stream], websocketUrl, onBall, onAux);

  return (
    <div>
      <MatchCard match={match} detailBasePath={null} />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {latestSeq > stream.since
          ? `Updated through delivery ${latestSeq}`
          : "Waiting for live updates"}
      </p>
    </div>
  );
}
