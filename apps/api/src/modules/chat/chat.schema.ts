import { pgTable, uuid, varchar, timestamp, index } from "drizzle-orm/pg-core";
import { matches } from "../matches/match.schema";
import { users } from "../auth/user.schema";
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    matchId: varchar("match_id", { length: 64 })
      .notNull()
      .references(() => matches.id),
    text: varchar("text", { length: 280 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_match_time_idx").on(t.matchId, t.createdAt)],
);
