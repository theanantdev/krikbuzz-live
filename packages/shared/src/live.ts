import { z } from "zod";

export const liveScoreboardSchema = z.object({
  runs: z.number().int().nonnegative(),
  wickets: z.number().int().nonnegative(),
  legalBalls: z.number().int().nonnegative(),
  overs: z.string(),
  runRate: z.number().nonnegative(),
  target: z.number().int().positive().nullable(),
  freeHit: z.boolean(),
});

export const liveBallSchema = z.object({
  type: z.literal("ball"),
  id: z.string(),
  matchId: z.string(),
  homeTeamId: z.string().optional(),
  awayTeamId: z.string().optional(),
  battingFirstTeamId: z.string().optional(),
  homeTeam: z.object({ id: z.string(), name: z.string() }).optional(),
  awayTeam: z.object({ id: z.string(), name: z.string() }).optional(),
  inningsId: z.string(),
  seq: z.number().int().positive(),
  cycle: z.number().int().positive(),
  innings: z.number().int().positive(),
  over: z.number().int().positive(),
  ball: z.number().int().positive(),
  outcome: z.enum(["dot", "1", "2", "3", "4", "6", "wicket", "wide", "no_ball"]),
  runs: z.number().int().nonnegative(),
  runsOffBat: z.number().int().nonnegative(),
  extras: z.number().int().nonnegative(),
  legal: z.boolean(),
  wicket: z.boolean(),
  startsOver: z.boolean(),
  endsOver: z.boolean(),
  freeHit: z.boolean(),
  batterId: z.string(),
  batterName: z.string(),
  bowlerId: z.string(),
  bowlerName: z.string(),
  scoreboard: liveScoreboardSchema,
  inningsEnded: z.boolean(),
  matchResult: z
    .object({
      kind: z.enum(["win", "tie", "abandoned", "ended"]),
      winnerTeamId: z.string().nullable(),
      message: z.string(),
    })
    .nullable(),
  commentary: z.string().nullable(),
  createdAt: z.string(),
});

export type LiveBall = z.infer<typeof liveBallSchema>;
export type LiveScoreboard = z.infer<typeof liveScoreboardSchema>;
