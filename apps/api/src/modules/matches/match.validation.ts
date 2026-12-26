import { z } from "zod";
import { teamIds } from "../teams/team.catalog";
import { outcomes } from "./match.engine";

const teamId = z.string().refine((id) => teamIds.includes(id), "Unknown team");
const duration = z.number().int().min(100).max(60_000);
export const scheduleSchema = z
  .strictObject({
    homeTeamId: teamId,
    awayTeamId: teamId,
    scheduledAt: z.iso.datetime({ offset: true }),
    ballDurationMs: duration.default(2500),
  })
  .refine((x) => x.homeTeamId !== x.awayTeamId, {
    path: ["awayTeamId"],
    message: "Choose two different teams",
  });
export const controlSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("start") }),
  z.strictObject({ action: z.literal("pause") }),
  z.strictObject({ action: z.literal("resume") }),
  z.strictObject({ action: z.literal("end"), message: z.string().trim().min(1).max(250) }),
  z.strictObject({ action: z.literal("abandon"), message: z.string().trim().min(1).max(250) }),
  z.strictObject({ action: z.literal("set-duration"), ballDurationMs: duration }),
  z.strictObject({ action: z.literal("next-ball"), outcome: z.enum(outcomes) }),
]);
export const simulateSchema = z.strictObject({ outcome: z.enum(outcomes).optional() });
export const sinceSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().min(0).max(2147483647));
export const ballCycleSchema = z
  .union([
    z.literal("current"),
    z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(2147483647)),
  ])
  .optional();
export type ScheduleInput = z.infer<typeof scheduleSchema>;
export type ControlInput = z.infer<typeof controlSchema>;
