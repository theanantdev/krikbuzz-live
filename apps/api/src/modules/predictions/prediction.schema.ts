import {
  pgTable,
  uuid,
  varchar,
  integer,
  pgEnum,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { matches } from "../matches/match.schema";
import { users } from "../auth/user.schema";
export const predictionBucket = pgEnum("prediction_bucket", ["0-5", "6-10", "11+"]);
export const predictions = pgTable(
  "predictions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    matchId: varchar("match_id", { length: 64 })
      .notNull()
      .references(() => matches.id),
    cycle: integer("cycle").notNull(),
    innings: integer("innings").notNull(),
    over: integer("over_number").notNull(),
    bucket: predictionBucket("bucket").notNull(),
    points: integer("points"),
    actualRuns: integer("actual_runs"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("prediction_fan_over_uq").on(t.userId, t.matchId, t.cycle, t.innings, t.over),
    index("prediction_match_over_idx").on(t.matchId, t.cycle, t.innings, t.over),
  ],
);
