import { and, eq, desc, sql, isNull } from "drizzle-orm";
import { balls, innings, matches, type MatchBall } from "../matches/match.schema";
import { predictions } from "./prediction.schema";
import { nextPredictableOver, runsBucket } from "./scoring";
import type { PredictionBucket } from "@krikbuzz/shared";
import { ApiError } from "../../lib/response";
import { db } from "../../config/postgresdb.config";
import { users } from "../auth/user.schema";
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function placePrediction(
  userId: string,
  matchId: string,
  input: { innings: number; over: number; bucket: PredictionBucket },
) {
  return db.transaction(async (tx) => {
    // Same row lock as the delivery writer. Checking and insertion are atomic
    // relative to the first legal OR illegal delivery.
    const [match] = await tx.select().from(matches).where(eq(matches.id, matchId)).for("update");
    if (!match) throw new ApiError(404, "MATCH_NOT_FOUND", "Match not found");
    if (!["scheduled", "live", "paused"].includes(match.status))
      throw new ApiError(409, "PREDICTION_LOCKED", "Match has ended");
    const [current] = await tx
      .select()
      .from(innings)
      .where(
        and(
          eq(innings.matchId, matchId),
          eq(innings.cycle, match.cycle),
          eq(innings.number, match.currentInnings),
        ),
      );
    const over = nextPredictableOver(
      current?.state.legalBalls ?? 0,
      current?.state.deliveriesInOver ?? 0,
    );
    if (input.innings !== match.currentInnings || input.over !== over)
      throw new ApiError(
        409,
        "PREDICTION_LOCKED",
        "That over is locked or not the next available over",
      );
    const [row] = await tx
      .insert(predictions)
      .values({ userId, matchId, cycle: match.cycle, ...input })
      .onConflictDoNothing()
      .returning();
    if (!row) throw new ApiError(409, "ALREADY_PREDICTED", "One prediction per over");
    return row;
  });
}

export async function settleOver(tx: Tx, ball: MatchBall) {
  if (!ball.endsOver && !ball.inningsEnded) return;
  const condition = and(
    eq(predictions.matchId, ball.matchId),
    eq(predictions.cycle, ball.cycle),
    eq(predictions.innings, ball.innings),
    eq(predictions.over, ball.over),
    isNull(predictions.points),
  );
  if (!ball.endsOver) {
    // Incomplete final over: no points, actualRuns null (void).
    await tx.update(predictions).set({ points: 0 }).where(condition);
  } else {
    const [total] = await tx
      .select({ runs: sql<number>`coalesce(sum(${balls.runs}),0)::int` })
      .from(balls)
      .where(
        and(
          eq(balls.matchId, ball.matchId),
          eq(balls.cycle, ball.cycle),
          eq(balls.innings, ball.innings),
          eq(balls.over, ball.over),
        ),
      );
    const runs = total?.runs ?? 0,
      actual = runsBucket(runs);
    await tx
      .update(predictions)
      .set({
        actualRuns: runs,
        points: sql`case when ${predictions.bucket} = ${actual} then 10 when (${predictions.bucket} = '6-10' or ${actual} = '6-10') then 3 else 0 end`,
      })
      .where(condition);
  }
  if (ball.inningsEnded)
    await tx
      .update(predictions)
      .set({ points: 0 })
      .where(
        and(
          eq(predictions.matchId, ball.matchId),
          eq(predictions.cycle, ball.cycle),
          eq(predictions.innings, ball.innings),
          isNull(predictions.points),
        ),
      );
}
export async function leaderboard(matchId: string) {
  const [match] = await db.select({ id: matches.id }).from(matches).where(eq(matches.id, matchId));
  if (!match) throw new ApiError(404, "MATCH_NOT_FOUND", "Match not found");
  return db
    .select({
      userId: users.id,
      name: users.name,
      points: sql<number>`coalesce(sum(${predictions.points}),0)::int`,
      predictions: sql<number>`count(*)::int`,
    })
    .from(predictions)
    .innerJoin(users, eq(users.id, predictions.userId))
    .where(eq(predictions.matchId, matchId))
    .groupBy(users.id, users.name)
    .orderBy(desc(sql`coalesce(sum(${predictions.points}),0)`), users.name, users.id)
    .limit(100);
}
export async function myPredictions(matchId: string, userId: string) {
  return db
    .select()
    .from(predictions)
    .where(and(eq(predictions.matchId, matchId), eq(predictions.userId, userId)))
    .orderBy(desc(predictions.createdAt))
    .limit(100);
}
