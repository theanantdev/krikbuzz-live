import { and, eq, isNull, lte, asc, sql, desc } from "drizzle-orm";
import { db } from "../../config/postgre.sql";
import { balls } from "../matches/match.schema";
import { aiJobs, summaries } from "./ai.schema";
import { selectCommentary, selectSummary } from "./commentary";
import { notifyWicket } from "../push/push.service";
import { publishAux } from "../ws/aux-events";
import type { AuxEvent } from "@krikbuzz/shared";

async function claim() {
  return db.transaction(async (tx) => {
    const jobs = await tx
      .select()
      .from(aiJobs)
      .where(and(isNull(aiJobs.doneAt), lte(aiJobs.availableAt, new Date())))
      .orderBy(asc(aiJobs.createdAt))
      .limit(6)
      .for("update", { skipLocked: true });
    for (const job of jobs)
      await tx
        .update(aiJobs)
        .set({ availableAt: new Date(Date.now() + 60000), attempts: job.attempts + 1 })
        .where(eq(aiJobs.id, job.id));
    return jobs;
  });
}
async function runJob(job: typeof aiJobs.$inferSelect) {
  let event: AuxEvent | undefined;
  try {
    const [ball] = await db.select().from(balls).where(eq(balls.id, job.ballId));
    if (!ball) throw new Error("Ball missing");
    if (job.kind === "commentary") {
      if (!ball.commentary) {
        const { line, source } = await selectCommentary(ball);
        const [updated] = await db
          .update(balls)
          .set({ commentary: line })
          .where(and(eq(balls.id, ball.id), isNull(balls.commentary)))
          .returning({ id: balls.id });
        if (updated)
          event = {
            type: "commentary",
            matchId: ball.matchId,
            seq: ball.seq,
            commentary: line,
            source,
          };
      }
    } else if (job.kind === "summary") {
      const score = ball.scoreboard;
      const [total] = await db
        .select({
          fours: sql<number>`count(*) filter(where ${balls.runsOffBat}=4)::int`,
          sixes: sql<number>`count(*) filter(where ${balls.runsOffBat}=6)::int`,
        })
        .from(balls)
        .where(eq(balls.inningsId, ball.inningsId));
      const leaders = await db
        .select({ name: balls.batterName, runs: sql<number>`sum(${balls.runsOffBat})::int` })
        .from(balls)
        .where(eq(balls.inningsId, ball.inningsId))
        .groupBy(balls.batterName)
        .orderBy(desc(sql`sum(${balls.runsOffBat})`), balls.batterName)
        .limit(1);
      const facts = [
        `Innings total: ${score.runs}/${score.wickets}.`,
        `${score.overs} overs at ${score.runRate.toFixed(2)} runs per over.`,
        `${total?.fours ?? 0} fours and ${total?.sixes ?? 0} sixes.`,
        ...(leaders[0] ? [`Leading batter: ${leaders[0].name}, ${leaders[0].runs} runs.`] : []),
      ];
      const answer = await selectSummary(facts);
      await db
        .insert(summaries)
        .values({
          inningsId: ball.inningsId,
          matchId: ball.matchId,
          cycle: ball.cycle,
          innings: ball.innings,
          ...answer,
        })
        .onConflictDoNothing();
      event = {
        type: "summary",
        matchId: ball.matchId,
        cycle: ball.cycle,
        innings: ball.innings,
        ...answer,
      };
    } else if (job.kind === "push") await notifyWicket(ball);
    await db.update(aiJobs).set({ doneAt: new Date() }).where(eq(aiJobs.id, job.id));
    if (event) publishAux(event);
  } catch (e) {
    console.error("Background job failed", job.id, e);
    await db
      .update(aiJobs)
      .set({
        availableAt: new Date(Date.now() + Math.min(60000, 1000 * 2 ** Math.min(job.attempts, 5))),
      })
      .where(eq(aiJobs.id, job.id));
  }
}
export function startAiWorker() {
  let running: Promise<void> | undefined;
  const tick = () => {
    if (!running)
      running = claim()
        .then((jobs) => Promise.allSettled(jobs.map(runJob)))
        .then(() => undefined)
        .catch((e) => console.error("Job worker", e))
        .finally(() => {
          running = undefined;
        });
  };
  const timer = setInterval(tick, 500);
  tick();
  return async () => {
    clearInterval(timer);
    await running;
  };
}
