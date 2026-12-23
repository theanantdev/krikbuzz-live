import { Router, type RequestHandler } from "express";
import { requireAuth, requireAdmin } from "../../middleware/auth";
import { sendError } from "../../lib/response";
import { teams } from "../teams/team.catalog";
import { controlSchema, scheduleSchema, simulateSchema, sinceSchema } from "./match.validation";
import {
  controlMatch,
  deliverBall,
  getBalls,
  getMatch,
  listMatches,
  MatchError,
  scheduleMatch,
} from "./match.service";
import type { ZodType } from "zod";

export const teamsRouter: Router = Router();
teamsRouter.get("/", (_req, res) => {
  res.json({ teams });
});
export const matchRouter: Router = Router();

function endpoint(handler: RequestHandler): RequestHandler {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      if (error instanceof MatchError) {
        sendError(res, error.status, error.code, error.message);
        return;
      }
      next(error);
    }
  };
}
function parse<T>(schema: ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new MatchError(
      422,
      "VALIDATION_ERROR",
      parsed.error.issues.map((x) => `${x.path.join(".") || "body"}: ${x.message}`).join("; "),
    );
  return parsed.data;
}
function id(value: unknown): string {
  if (typeof value !== "string" || !/^[a-zA-Z0-9-]{1,64}$/.test(value))
    throw new MatchError(422, "VALIDATION_ERROR", "Invalid match id");
  return value;
}
matchRouter.get(
  "/",
  endpoint(async (_req, res) => {
    res.json({ matches: await listMatches() });
  }),
);
matchRouter.get(
  "/:id/balls",
  endpoint(async (req, res) => {
    const since = parse(sinceSchema, req.query.since ?? "0");
    res.json({ balls: await getBalls(id(req.params.id), since) });
  }),
);
matchRouter.get(
  "/:id",
  endpoint(async (req, res) => {
    res.json({ match: await getMatch(id(req.params.id)) });
  }),
);
matchRouter.post(
  "/",
  requireAuth,
  requireAdmin,
  endpoint(async (req, res) => {
    const match = await scheduleMatch(parse(scheduleSchema, req.body));
    res.status(201).json({ success: true, message: "Match scheduled", data: match });
  }),
);
matchRouter.post(
  "/:id/control",
  requireAuth,
  requireAdmin,
  endpoint(async (req, res) => {
    const match = await controlMatch(id(req.params.id), parse(controlSchema, req.body));
    res.json({ success: true, message: "Match updated", data: match });
  }),
);
matchRouter.post(
  "/:id/simulate",
  requireAuth,
  requireAdmin,
  endpoint(async (req, res) => {
    const input = parse(simulateSchema, req.body ?? {});
    const ball = await deliverBall(id(req.params.id), true, input.outcome);
    res.json({ success: true, message: "Delivery simulated", data: ball });
  }),
);
