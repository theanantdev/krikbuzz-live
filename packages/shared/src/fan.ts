import { z } from "zod";
export const buckets = ["0-5", "6-10", "11+"] as const;
export const predictionSchema = z.strictObject({
  innings: z.number().int().min(1).max(2),
  over: z.number().int().min(1).max(20),
  bucket: z.enum(buckets),
});
export type PredictionBucket = (typeof buckets)[number];
export const chatSchema = z.strictObject({ text: z.string().trim().min(1).max(280) });
export const askSchema = z.strictObject({ question: z.string().trim().min(2).max(300) });
export const chatMessageSchema = z.object({
  id: z.string(),
  matchId: z.string(),
  userId: z.string(),
  name: z.string(),
  text: z.string(),
  createdAt: z.string(),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export interface MatchSummary {
  cycle: number;
  innings: number;
  highlights: string[];
  source: "llm" | "fallback";
}
export const auxEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("leaderboard"),
    matchId: z.string(),
    leaderboard: z.array(
      z.object({
        userId: z.string(),
        name: z.string(),
        points: z.number(),
        predictions: z.number(),
      }),
    ),
  }),
  z.object({
    type: z.literal("match-status"),
    matchId: z.string(),
    status: z.enum(["scheduled", "live", "paused", "completed", "abandoned"]),
    cycle: z.number().int().positive().optional(),
    currentInnings: z.number().int().positive().optional(),
    homeTeamId: z.string().optional(),
    awayTeamId: z.string().optional(),
    battingFirstTeamId: z.string().optional(),
    homeTeam: z.object({ id: z.string(), name: z.string() }).optional(),
    awayTeam: z.object({ id: z.string(), name: z.string() }).optional(),
  }),
  z.object({ type: z.literal("chat"), matchId: z.string(), message: chatMessageSchema }),
  z.object({
    type: z.literal("commentary"),
    matchId: z.string(),
    seq: z.number().int().positive(),
    commentary: z.string(),
    source: z.enum(["llm", "fallback"]),
  }),
  z.object({
    type: z.literal("summary"),
    matchId: z.string(),
    cycle: z.number().int(),
    innings: z.number().int(),
    highlights: z.array(z.string()).length(3),
    source: z.enum(["llm", "fallback"]),
  }),
]);
export type AuxEvent = z.infer<typeof auxEventSchema>;
