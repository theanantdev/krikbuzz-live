import { and, asc, eq, gt } from "drizzle-orm";
import { liveBallSchema, type LiveBall } from "@krikbuzz/shared";
import { balls, matches, type MatchBall } from "../../modules/matches/match.schema";
import { db } from "../../config/postgresdb.config";

export function serializeBall(row: MatchBall): LiveBall {
  return liveBallSchema.parse({
    ...row,
    type: "ball",
    createdAt: row.createdAt.toISOString(),
  });
}

export async function getLastSeq(matchId: string): Promise<number | null> {
  const [match] = await db
    .select({ lastSeq: matches.lastSeq })
    .from(matches)
    .where(eq(matches.id, matchId))
    .limit(1);
  return match?.lastSeq ?? null;
}

export async function readBallPage(
  matchId: string,
  since: number,
  limit: number,
): Promise<LiveBall[]> {
  return (
    await db
      .select()
      .from(balls)
      .where(and(eq(balls.matchId, matchId), gt(balls.seq, since)))
      .orderBy(asc(balls.seq))
      .limit(limit)
  ).map(serializeBall);
}
