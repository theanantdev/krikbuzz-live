import {
  pgTable,
  pgEnum,
  varchar,
  uuid,
  integer,
  timestamp,
  jsonb,
  text,
  boolean,
  unique,
  index,
} from "drizzle-orm/pg-core";
import type { InningsState, Outcome, Scoreboard } from "./match.engine";

export const matchStatus = pgEnum("match_status", [
  "scheduled",
  "live",
  "paused",
  "completed",
  "abandoned",
]);
export const matchOutcome = pgEnum("match_outcome", [
  "dot",
  "1",
  "2",
  "3",
  "4",
  "6",
  "wicket",
  "wide",
  "no_ball",
]);
export type MatchResult = {
  kind: "win" | "tie" | "abandoned" | "ended";
  winnerTeamId: string | null;
  message: string;
};
export const matches = pgTable(
  "matches",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    homeTeamId: varchar("home_team_id", { length: 8 }).notNull(),
    awayTeamId: varchar("away_team_id", { length: 8 }).notNull(),
    battingFirstTeamId: varchar("batting_first_team_id", { length: 8 }).notNull(),
    status: matchStatus("status").notNull().default("scheduled"),
    source: varchar("source", { length: 16 }).notNull().default("admin"),
    cycle: integer("cycle").notNull().default(1),
    currentInnings: integer("current_innings").notNull().default(1),
    lastSeq: integer("last_seq").notNull().default(0),
    ballDurationMs: integer("ball_duration_ms").notNull().default(2500),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    nextBallAt: timestamp("next_ball_at", { withTimezone: true }),
    pendingOutcome: matchOutcome("pending_outcome"),
    result: jsonb("result").$type<MatchResult>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("matches_due_idx").on(t.status, t.nextBallAt),
    index("matches_schedule_idx").on(t.status, t.scheduledAt),
  ],
);
export const innings = pgTable(
  "innings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    matchId: varchar("match_id", { length: 64 })
      .notNull()
      .references(() => matches.id),
    cycle: integer("cycle").notNull(),
    number: integer("number").notNull(),
    battingTeamId: varchar("batting_team_id", { length: 8 }).notNull(),
    bowlingTeamId: varchar("bowling_team_id", { length: 8 }).notNull(),
    target: integer("target"),
    state: jsonb("state").$type<InningsState>().notNull(),
    finalResult: jsonb("final_result").$type<MatchResult>(),
  },
  (t) => [unique("innings_match_cycle_number_uq").on(t.matchId, t.cycle, t.number)],
);
export const balls = pgTable(
  "balls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    matchId: varchar("match_id", { length: 64 })
      .notNull()
      .references(() => matches.id),
    inningsId: uuid("innings_id")
      .notNull()
      .references(() => innings.id),
    seq: integer("seq").notNull(),
    cycle: integer("cycle").notNull(),
    innings: integer("innings").notNull(),
    over: integer("over_number").notNull(),
    ball: integer("ball_number").notNull(),
    outcome: matchOutcome("outcome").notNull(),
    runs: integer("runs").notNull(),
    runsOffBat: integer("runs_off_bat").notNull(),
    extras: integer("extras").notNull(),
    legal: boolean("legal").notNull(),
    wicket: boolean("wicket").notNull(),
    startsOver: boolean("starts_over").notNull(),
    endsOver: boolean("ends_over").notNull(),
    freeHit: boolean("free_hit").notNull(),
    batterId: varchar("batter_id", { length: 32 }).notNull(),
    batterName: varchar("batter_name", { length: 100 }).notNull(),
    bowlerId: varchar("bowler_id", { length: 32 }).notNull(),
    bowlerName: varchar("bowler_name", { length: 100 }).notNull(),
    scoreboard: jsonb("scoreboard").$type<Scoreboard>().notNull(),
    inningsEnded: boolean("innings_ended").notNull(),
    matchResult: jsonb("match_result").$type<MatchResult>(),
    commentary: text("commentary"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("balls_match_seq_uq").on(t.matchId, t.seq),
    index("balls_innings_over_idx").on(t.inningsId, t.over),
  ],
);
export type Match = typeof matches.$inferSelect;
export type MatchBall = typeof balls.$inferSelect;
