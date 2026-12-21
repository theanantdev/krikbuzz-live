import { Router } from "express";
import { z } from "zod";
export const healthSchema = z.object({ status: z.literal("ok") });
export type HealthResponse = z.infer<typeof healthSchema>;

export const healthRouter: Router = Router();
healthRouter.get("/", (_req, res) => {
  const body: HealthResponse = { status: "ok" };
  res.json(body);
});
