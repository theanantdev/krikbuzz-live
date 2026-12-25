import { eq, desc } from "drizzle-orm";
import { db } from "../../config/postgresdb.config";
import { chatMessages } from "./chat.schema";
import { matches } from "../matches/match.schema";
import { takeSlot } from "../../middleware/rateLimit";
import { moderate } from "../ai/moderation";
import { ApiError } from "../../lib/response";
import type { PublicUser, ChatMessage } from "@krikbuzz/shared";
import { publishAux } from "../ws/aux-events";
import { users } from "../auth/user.schema";
export async function listChat(matchId: string): Promise<ChatMessage[]> {
  const rows = await db
    .select({
      id: chatMessages.id,
      matchId: chatMessages.matchId,
      userId: chatMessages.userId,
      name: users.name,
      text: chatMessages.text,
      createdAt: chatMessages.createdAt,
    })
    .from(chatMessages)
    .innerJoin(users, eq(users.id, chatMessages.userId))
    .where(eq(chatMessages.matchId, matchId))
    .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
    .limit(50);
  return rows.reverse().map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}
export async function postChat(matchId: string, user: PublicUser, text: string) {
  await takeSlot(`chat:${user.id}`);
  const [match] = await db.select({ id: matches.id }).from(matches).where(eq(matches.id, matchId));
  if (!match) throw new ApiError(404, "MATCH_NOT_FOUND", "Match not found");
  await moderate(text);
  const [row] = await db
    .insert(chatMessages)
    .values({ matchId, userId: user.id, text })
    .returning();
  if (!row) throw new ApiError(500, "CHAT_SAVE_FAILED", "Unable to save message");
  const message = { ...row, name: user.name, createdAt: row.createdAt.toISOString() };
  publishAux({ type: "chat", matchId, message });
  return message;
}
