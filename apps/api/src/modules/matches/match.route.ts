import { Router, type RequestHandler } from "express";
import { requireAuth, requireAdmin } from "../../middleware/auth";
import { sendError } from "../../lib/response";
import { teams } from "../teams/team.catalog";
import {
  ballCycleSchema,
  controlSchema,
  scheduleSchema,
  simulateSchema,
  sinceSchema,
} from "./match.validation";
import { askSchema, chatSchema, predictionSchema, type PublicUser } from "@krikbuzz/shared";
import { answerQuestion } from "../ai/grounded";
import { listChat, postChat } from "../chat/chat.service";
import { leaderboard, myPredictions, placePrediction } from "../predictions/prediction.service";
import { summaries } from "../ai/ai.schema";
import { db } from "../../config/postgresdb.config";
import { and, asc, eq } from "drizzle-orm";
import { publishAux } from "../ws/aux-events";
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
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(value))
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
    const cycle = parse(ballCycleSchema, req.query.cycle);
    res.json({ balls: await getBalls(id(req.params.id), since, cycle) });
  }),
);
matchRouter.get(
  "/:id/leaderboard",
  endpoint(async (req, res) => {
    res.json({ leaderboard: await leaderboard(id(req.params.id)) });
  }),
);
matchRouter.post(
  "/:id/predictions",
  requireAuth,
  endpoint(async (req, res) => {
    const user = res.locals.user as PublicUser;
    const prediction = await placePrediction(
      user.id,
      id(req.params.id),
      parse(predictionSchema, req.body),
    );
    res.status(201).json({ prediction });
  }),
);
matchRouter.get(
  "/:id/predictions/me",
  requireAuth,
  endpoint(async (req, res) => {
    const user = res.locals.user as PublicUser;
    const matchId = id(req.params.id);
    await getMatch(matchId);
    res.json({ predictions: await myPredictions(matchId, user.id) });
  }),
);
matchRouter.get(
  "/:id/chat",
  endpoint(async (req, res) => {
    const matchId = id(req.params.id);
    await getMatch(matchId);
    res.json({ messages: await listChat(matchId) });
  }),
);
matchRouter.post(
  "/:id/chat",
  requireAuth,
  endpoint(async (req, res) => {
    const user = res.locals.user as PublicUser;
    const { text } = parse(chatSchema, req.body);
    const message = await postChat(id(req.params.id), user, text);
    res.status(201).json({ message });
  }),
);
matchRouter.post(
  "/:id/ask",
  endpoint(async (req, res) => {
    const { question } = parse(askSchema, req.body);
    const answer = await answerQuestion(id(req.params.id), question);
    res.json({ answer });
  }),
);
matchRouter.get(
  "/:id/summaries",
  endpoint(async (req, res) => {
    const matchId = id(req.params.id);
    const match = await getMatch(matchId);
    const cycle = parse(ballCycleSchema, req.query.cycle);
    const rows = await db
      .select()
      .from(summaries)
      .where(
        cycle
          ? and(
              eq(summaries.matchId, matchId),
              eq(summaries.cycle, cycle === "current" ? match.cycle : cycle),
            )
          : eq(summaries.matchId, matchId),
      )
      .orderBy(asc(summaries.cycle), asc(summaries.innings));
    res.json({ summaries: rows });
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
    const matchId = id(req.params.id);
    const match = await controlMatch(matchId, parse(controlSchema, req.body));
    publishAux({
      type: "match-status",
      matchId,
      status: match.status,
      cycle: match.cycle,
      currentInnings: match.currentInnings,
      homeTeamId: match.homeTeamId,
      awayTeamId: match.awayTeamId,
      battingFirstTeamId: match.battingFirstTeamId,
      homeTeam: { id: match.homeTeam.id, name: match.homeTeam.name },
      awayTeam: { id: match.awayTeam.id, name: match.awayTeam.name },
    });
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
