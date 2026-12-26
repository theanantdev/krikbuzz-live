"use client";

import { useCallback, useMemo, useState } from "react";
import type { AuxEvent, LiveBall, MatchGroup } from "@krikbuzz/shared";
import type { ApiMatchRecord } from "@/actions/matches";
import type { MatchStreamInfo } from "@/lib/live-match";
import { applyLiveBall, applyMatchStatus } from "@/lib/live-match";
import { useMatchEvents } from "@/lib/use-match-events";
import MatchList from "./match-list";

interface Props {
  groups: MatchGroup[];
  records: ApiMatchRecord[];
  websocketUrl: string;
  detailBasePath?: string;
}

export default function LiveMatchList({
  groups: initialGroups,
  records,
  websocketUrl,
  detailBasePath,
}: Props) {
  const [groups, setGroups] = useState(initialGroups);
  const streams = useMemo(
    () =>
      records
        .filter(
          (record) =>
            (record.status !== "completed" && record.status !== "abandoned") ||
            record.id === "demo",
        )
        .map((record): MatchStreamInfo => ({
          matchId: record.id,
          since: record.lastSeq,
          cycle: record.cycle,
          homeTeamId: record.homeTeamId,
          awayTeamId: record.awayTeamId,
          battingFirstTeamId: record.battingFirstTeamId,
        })),
    [records],
  );
  const streamById = useMemo(
    () => new Map(streams.map((stream) => [stream.matchId, stream])),
    [streams],
  );

  const onBall = useCallback(
    (ball: LiveBall) => {
      const stream = streamById.get(ball.matchId);
      if (!stream) return;
      setGroups((current) =>
        current.map((group) => ({
          ...group,
          matches: group.matches.map((match) =>
            match.id === ball.matchId ? applyLiveBall(match, stream, ball) : match,
          ),
        })),
      );
    },
    [streamById],
  );

  const onAux = useCallback((event: AuxEvent) => {
    if (event.type !== "match-status") return;
    setGroups((current) =>
      current.map((group) => ({
        ...group,
        matches: group.matches.map((match) =>
          match.id === event.matchId ? applyMatchStatus(match, event.status) : match,
        ),
      })),
    );
  }, []);

  useMatchEvents(streams, websocketUrl, onBall, onAux);

  return <MatchList groups={groups} detailBasePath={detailBasePath} />;
}
