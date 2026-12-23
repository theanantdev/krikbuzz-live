import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  jsonb,
  text,
  index,
} from "drizzle-orm/pg-core";
import { matches, balls } from "../matches/match.schema";
export const aiJobs = pgTable(
  "ai_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: varchar("kind", { length: 24 }).notNull(),
    matchId: varchar("match_id", { length: 64 })
      .notNull()
      .references(() => matches.id),
    ballId: uuid("ball_id")
      .notNull()
      .references(() => balls.id, { onDelete: "cascade" }),
    attempts: integer("attempts").notNull().default(0),
    availableAt: timestamp("available_at", { withTimezone: true }).notNull().defaultNow(),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_jobs_due_idx").on(t.doneAt, t.availableAt)],
);
export const summaries = pgTable("innings_summaries", {
  inningsId: uuid("innings_id").primaryKey(),
  matchId: varchar("match_id", { length: 64 })
    .notNull()
    .references(() => matches.id),
  cycle: integer("cycle").notNull(),
  innings: integer("innings").notNull(),
  highlights: jsonb("highlights").$type<string[]>().notNull(),
  source: varchar("source", { length: 12 }).notNull(),
});
