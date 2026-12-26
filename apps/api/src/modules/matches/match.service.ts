import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import { and, asc, desc, eq, gt, lte, or, sql } from "drizzle-orm";
import { predictions } from "../predictions/prediction.schema";
import { isNull } from "drizzle-orm";
import { settleOver } from "../predictions/prediction.service";
import { aiJobs } from "../ai/ai.schema";
import { publishAux } from "../ws/aux-events";
import { getTeam, randomTeams } from "../teams/team.catalog";
import { applyBall, initialInnings, randomOutcome, scoreboard, type Outcome } from "./match.engine";
import {
  balls,
  innings,
  matches,
  type Match,
  type MatchBall,
  type MatchResult,
} from "./match.schema";
import type { ControlInput, ScheduleInput } from "./match.validation";
import { db } from "../../config/postgresdb.config";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
const DEMO = "demo";
const AUTO_SCHEDULE_LOCK = 728321;
const defaultDuration = 2500;
export class MatchError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
const conflict = (message: string) => new MatchError(409, "MATCH_CONFLICT", message);
export const matchEvents = new EventEmitter();
export function ballEvent(
  row: MatchBall,
  match?: Pick<Match, "homeTeamId" | "awayTeamId" | "battingFirstTeamId">,
) {
  return {
    type: "ball" as const,
    ...row,
    ...(match
      ? {
          homeTeamId: match.homeTeamId,
          awayTeamId: match.awayTeamId,
          battingFirstTeamId: match.battingFirstTeamId,
          homeTeam: { id: match.homeTeamId, name: getTeam(match.homeTeamId).name },
          awayTeam: { id: match.awayTeamId, name: getTeam(match.awayTeamId).name },
        }
      : {}),
  };
}

function battingFirst(a: string, b: string) {
  return Math.random() < 0.5 ? a : b;
}
function otherTeam(match: Match, id: string) {
  return match.homeTeamId === id ? match.awayTeamId : match.homeTeamId;
}
function later(ms: number) {
  return new Date(Date.now() + ms);
}

async function lockMatch(tx: Tx, id: string) {
  const [match] = await tx.select().from(matches).where(eq(matches.id, id)).for("update");
  if (!match) throw new MatchError(404, "MATCH_NOT_FOUND", "Match not found");
  return match;
}
async function getInnings(tx: Tx, match: Match) {
  const [row] = await tx
    .select()
    .from(innings)
    .where(
      and(
        eq(innings.matchId, match.id),
        eq(innings.cycle, match.cycle),
        eq(innings.number, match.currentInnings),
      ),
    );
  return row;
}
async function newInnings(
  tx: Tx,
  match: Match,
  number: number,
  batting: string,
  target: number | null,
) {
  const [row] = await tx
    .insert(innings)
    .values({
      matchId: match.id,
      cycle: match.cycle,
      number,
      battingTeamId: batting,
      bowlingTeamId: otherTeam(match, batting),
      target,
      state: initialInnings(),
    })
    .returning();
  return row;
}
function publicMatch(match: Match) {
  const { pendingOutcome: _hidden, ...visible } = match;
  return { ...visible, homeTeam: getTeam(match.homeTeamId), awayTeam: getTeam(match.awayTeamId) };
}

export async function ensureDemo() {
  const [homeTeamId, awayTeamId] = randomTeams();
  await db
    .insert(matches)
    .values({
      id: DEMO,
      homeTeamId,
      awayTeamId,
      battingFirstTeamId: battingFirst(homeTeamId, awayTeamId),
      source: "demo",
      scheduledAt: new Date(),
      ballDurationMs: defaultDuration,
    })
    .onConflictDoNothing({ target: matches.id });
}
export async function scheduleMatch(input: ScheduleInput) {
  const when = new Date(input.scheduledAt);
  if (!Number.isFinite(when.getTime()))
    throw new MatchError(422, "VALIDATION_ERROR", "Invalid scheduled time");
  const row = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${AUTO_SCHEDULE_LOCK})`);
    const [match] = await tx
      .insert(matches)
      .values({
        id: randomUUID(),
        homeTeamId: input.homeTeamId,
        awayTeamId: input.awayTeamId,
        battingFirstTeamId: battingFirst(input.homeTeamId, input.awayTeamId),
        scheduledAt: when,
        ballDurationMs: input.ballDurationMs,
        source: "admin",
      })
      .returning();
    return match;
  });
  if (!row) throw new Error("Unable to schedule match");
  return publicMatch(row);
}
export async function ensureUpcomingMatch() {
  await db.transaction(async (tx) => {
    // Across API instances, only one automatic schedule check can insert at a time.
    await tx.execute(sql`select pg_advisory_xact_lock(${AUTO_SCHEDULE_LOCK})`);
    const [upcoming] = await tx
      .select({ id: matches.id })
      .from(matches)
      .where(and(eq(matches.status, "scheduled"), sql`${matches.id} <> ${DEMO}`))
      .limit(1);
    if (upcoming) return;
    const [homeTeamId, awayTeamId] = randomTeams();
    await tx.insert(matches).values({
      id: randomUUID(),
      homeTeamId,
      awayTeamId,
      battingFirstTeamId: battingFirst(homeTeamId, awayTeamId),
      scheduledAt: later(30_000 + Math.floor(Math.random() * 90_000)),
      source: "auto",
      ballDurationMs: defaultDuration,
    });
  });
}
export async function listMatches() {
  const rows = await db
    .select({ match: matches, inning: innings })
    .from(matches)
    .leftJoin(
      innings,
      and(
        eq(innings.matchId, matches.id),
        eq(innings.cycle, matches.cycle),
        eq(innings.number, matches.currentInnings),
      ),
    )
    .orderBy(desc(matches.scheduledAt));
  return rows.map(({ match, inning }) => ({
    ...publicMatch(match),
    scoreboard: inning
      ? scoreboard(inning.state, inning.target)
      : scoreboard(initialInnings(), null),
  }));
}
export async function getMatch(id: string) {
  return db.transaction(
    async (tx) => {
      const [match] = await tx.select().from(matches).where(eq(matches.id, id));
      if (!match) throw new MatchError(404, "MATCH_NOT_FOUND", "Match not found");
      const rows = await tx
        .select()
        .from(innings)
        .where(and(eq(innings.matchId, id), eq(innings.cycle, match.cycle)))
        .orderBy(asc(innings.number));
      const current = rows.find((i) => i.number === match.currentInnings);
      return {
        ...publicMatch(match),
        scoreboard: current
          ? scoreboard(current.state, current.target)
          : scoreboard(initialInnings(), null),
        innings: rows.map((row) => ({
          id: row.id,
          number: row.number,
          battingTeamId: row.battingTeamId,
          bowlingTeamId: row.bowlingTeamId,
          scoreboard: scoreboard(row.state, row.target),
          complete: row.state.complete,
        })),
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}
export async function getBalls(id: string, since: number, cycleFilter?: "current" | number) {
  const [match] = await db
    .select({
      id: matches.id,
      cycle: matches.cycle,
      homeTeamId: matches.homeTeamId,
      awayTeamId: matches.awayTeamId,
      battingFirstTeamId: matches.battingFirstTeamId,
    })
    .from(matches)
    .where(eq(matches.id, id));
  if (!match) throw new MatchError(404, "MATCH_NOT_FOUND", "Match not found");
  return (
    await db
      .select()
      .from(balls)
      .where(
        and(
          eq(balls.matchId, id),
          gt(balls.seq, since),
          ...(cycleFilter
            ? [eq(balls.cycle, cycleFilter === "current" ? match.cycle : cycleFilter)]
            : []),
        ),
      )
      .orderBy(asc(balls.seq))
  ).map((row) => ballEvent(row, match));
}

async function startRound(tx: Tx, match: Match, reset: boolean) {
  const [homeTeamId, awayTeamId] = reset ? randomTeams() : [match.homeTeamId, match.awayTeamId];
  const first = reset ? battingFirst(homeTeamId, awayTeamId) : match.battingFirstTeamId;
  const [started] = await tx
    .update(matches)
    .set({
      status: "live",
      homeTeamId,
      awayTeamId,
      battingFirstTeamId: first,
      cycle: match.cycle + (reset ? 1 : 0),
      currentInnings: 1,
      result: null,
      nextBallAt: new Date(),
      pendingOutcome: null,
    })
    .where(eq(matches.id, match.id))
    .returning();
  if (!started) throw new Error("Unable to start match");
  await newInnings(tx, started, 1, first, null);
  return started;
}
function matchResultForChase(
  runs: number,
  target: number,
  batting: string,
  bowling: string,
  wickets: number,
): MatchResult {
  if (runs >= target)
    return {
      kind: "win",
      winnerTeamId: batting,
      message: `${getTeam(batting).name} won by ${10 - wickets} wickets`,
    };
  if (runs === target - 1) return { kind: "tie", winnerTeamId: null, message: "Match tied" };
  return {
    kind: "win",
    winnerTeamId: bowling,
    message: `${getTeam(bowling).name} won by ${target - 1 - runs} runs`,
  };
}

/** All writers (scheduler and admin) take the same match row lock. */
export async function deliverBall(id: string, manual = false, explicitOutcome?: Outcome) {
  const committed = await db.transaction(async (tx) => {
    let match = await lockMatch(tx, id);
    const previousStatus = match.status;
    const now = Date.now();
    if (match.status === "scheduled") {
      if (!manual && match.scheduledAt.getTime() > now) return null;
      match = await startRound(tx, match, false);
    } else if (
      match.id === DEMO &&
      (match.status === "completed" || match.status === "abandoned")
    ) {
      if (!manual && (!match.nextBallAt || match.nextBallAt.getTime() > now)) return null;
      match = await startRound(tx, match, true);
    } else if (match.status !== "live") {
      if (manual) throw conflict("Match is not live; resume or schedule it first");
      return null;
    } else if (!manual && (!match.nextBallAt || match.nextBallAt.getTime() > now)) {
      return null;
    }
    let currentInnings = match.currentInnings;
    let inning = await getInnings(tx, match);
    if (!inning) throw new Error("Live match has no innings");
    // Recover live matches whose completed first innings was left current.
    if (inning.state.complete && inning.number === 1) {
      const chase = await newInnings(tx, match, 2, inning.bowlingTeamId, inning.state.runs + 1);
      if (!chase) throw new Error("Unable to start second innings");
      const [updated] = await tx
        .update(matches)
        .set({ currentInnings: 2, nextBallAt: new Date() })
        .where(eq(matches.id, id))
        .returning();
      if (!updated) throw new Error("Unable to advance to second innings");
      match = updated;
      currentInnings = 2;
      inning = chase;
    }

    const outcome = explicitOutcome ?? match.pendingOutcome ?? randomOutcome(inning.state.freeHit);
    if (inning.state.freeHit && outcome === "wicket")
      throw conflict("Cannot bowl the striker out on a free hit");
    const next = applyBall(
      inning.state,
      outcome,
      inning.battingTeamId,
      inning.bowlingTeamId,
      inning.target,
    );
    const seq = match.lastSeq + 1;
    let result: MatchResult | null = null;
    if (next.state.complete && inning.number === 1) {
      const chase = await newInnings(tx, match, 2, inning.bowlingTeamId, next.state.runs + 1);
      if (!chase) throw new Error("Unable to start second innings");
      currentInnings = 2;
    }
    if (next.state.complete && inning.number === 2) {
      if (inning.target === null) throw new Error("Chase target missing");
      result = matchResultForChase(
        next.state.runs,
        inning.target,
        inning.battingTeamId,
        inning.bowlingTeamId,
        next.state.wickets,
      );
    }
    await tx
      .update(innings)
      .set({ state: next.state, finalResult: result })
      .where(eq(innings.id, inning.id));
    const [stored] = await tx
      .insert(balls)
      .values({
        matchId: id,
        inningsId: inning.id,
        seq,
        cycle: match.cycle,
        innings: inning.number,
        ...next.delivery,
        scoreboard: next.scoreboard,
        inningsEnded: next.state.complete,
        matchResult: result,
      })
      .returning();
    if (!stored) throw new Error("Unable to store delivery");
    await settleOver(tx, stored);
    await tx.insert(aiJobs).values({
      kind: "commentary",
      matchId: id,
      ballId: stored.id,
    });
    if (stored.inningsEnded)
      await tx.insert(aiJobs).values({
        kind: "summary",
        matchId: id,
        ballId: stored.id,
      });

    const [updatedMatch] = await tx
      .update(matches)
      .set({
        lastSeq: seq,
        currentInnings,
        pendingOutcome: null,
        status: result ? "completed" : "live",
        result,
        nextBallAt: result && match.id !== DEMO ? null : later(match.ballDurationMs),
      })
      .where(eq(matches.id, id))
      .returning();
    if (!updatedMatch) throw new Error("Unable to update match");
    return {
      row: stored,
      match: updatedMatch,
      statusChanged: previousStatus !== updatedMatch.status,
    };
  });
  const row = committed?.row;
  if (committed?.statusChanged) {
    const { match } = committed;
    publishAux({
      type: "match-status",
      matchId: id,
      status: match.status,
      cycle: match.cycle,
      currentInnings: match.currentInnings,
      homeTeamId: match.homeTeamId,
      awayTeamId: match.awayTeamId,
      battingFirstTeamId: match.battingFirstTeamId,
      homeTeam: { id: match.homeTeamId, name: getTeam(match.homeTeamId).name },
      awayTeam: { id: match.awayTeamId, name: getTeam(match.awayTeamId).name },
    });
  }
  // Publication is AFTER commit. Persisted replay remains available if a subscriber fails.
  if (row) {
    const event = ballEvent(row, committed.match);
    // Listeners must be nonblocking. Fan-out/Redis is connected in the next phase.
    for (const listener of matchEvents.rawListeners("ball")) {
      try {
        Promise.resolve(listener.call(matchEvents, event)).catch(() =>
          console.error("Ball listener failed"),
        );
      } catch {
        console.error("Ball listener failed");
      }
    }
    return event;
  }
  return null;
}

export async function controlMatch(id: string, input: ControlInput) {
  return db.transaction(async (tx) => {
    const match = await lockMatch(tx, id);
    const active = match.status === "live" || match.status === "paused";
    const terminal = match.status === "completed" || match.status === "abandoned";
    if (terminal) throw conflict("Match is already ended");
    let changes: Partial<typeof matches.$inferInsert>;
    switch (input.action) {
      case "start":
        if (match.status !== "scheduled") throw conflict("Only a scheduled match can start");
        changes = { scheduledAt: new Date() };
        break;
      case "pause":
        if (id === DEMO) throw conflict("The demo must remain always live");
        if (match.status !== "live") throw conflict("Only a live match can pause");
        changes = { status: "paused", nextBallAt: null };
        break;
      case "resume":
        if (match.status !== "paused") throw conflict("Only a paused match can resume");
        changes = { status: "live", nextBallAt: new Date() };
        break;
      case "set-duration":
        if (id === DEMO && input.ballDurationMs > defaultDuration)
          throw conflict("Demo duration must be at most 2500ms");
        changes = {
          ballDurationMs: input.ballDurationMs,
          ...(match.status === "live" ? { nextBallAt: later(input.ballDurationMs) } : {}),
        };
        break;
      case "next-ball": {
        if (!active) throw conflict("Match must be live or paused");
        const inning = await getInnings(tx, match);
        if (!inning) throw conflict("No current innings");
        if (inning.state.freeHit && input.outcome === "wicket")
          throw conflict("Cannot bowl the striker out on a free hit");
        changes = { pendingOutcome: input.outcome };
        break;
      }
      case "end":
      case "abandon": {
        await tx
          .update(predictions)
          .set({ points: 0 })
          .where(
            and(
              eq(predictions.matchId, id),
              eq(predictions.cycle, match.cycle),
              isNull(predictions.points),
            ),
          );
        const result: MatchResult = {
          kind: input.action === "abandon" ? "abandoned" : "ended",
          winnerTeamId: null,
          message: input.message,
        };
        const inning = await getInnings(tx, match);
        if (inning)
          await tx
            .update(innings)
            .set({ finalResult: result, state: { ...inning.state, complete: true } })
            .where(eq(innings.id, inning.id));
        changes = {
          status: input.action === "abandon" ? "abandoned" : "completed",
          result,
          pendingOutcome: null,
          nextBallAt: id === DEMO ? later(match.ballDurationMs) : null,
        };
        break;
      }
    }
    const [updated] = await tx.update(matches).set(changes).where(eq(matches.id, id)).returning();
    if (!updated) throw new Error("Unable to update match");
    return { ...publicMatch(updated), pendingOutcome: updated.pendingOutcome };
  });
}

export async function dueMatchIds() {
  const now = new Date();
  const rows = await db
    .select({ id: matches.id })
    .from(matches)
    .where(
      or(
        and(eq(matches.status, "scheduled"), lte(matches.scheduledAt, now)),
        and(eq(matches.status, "live"), lte(matches.nextBallAt, now)),
        and(
          eq(matches.id, DEMO),
          or(eq(matches.status, "completed"), eq(matches.status, "abandoned")),
          lte(matches.nextBallAt, now),
        ),
      ),
    )
    .orderBy(asc(matches.nextBallAt));
  return rows.map((r) => r.id);
}
