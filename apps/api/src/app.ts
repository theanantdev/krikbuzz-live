import express, { type Express } from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.config";
import { healthRouter } from "./modules/health/health.route";
import { matchRouter, teamsRouter } from "./modules/matches/match.route";
import { errorResponse, sendError } from "./lib/response";
import { authRouter } from "./modules/auth/auth.route";

export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.ALLOWED_ORIGINS.includes(origin)),
      methods: ["GET", "POST", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );
  app.use(express.json({ limit: "32kb" }));
  app.use(
    rateLimit({
      windowMs: 60000,
      limit: 10000,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      handler: (_req, res) => {
        sendError(res, 429, "RATE_LIMIT", "Too many requests");
      },
    }),
  );
  app.use("/healthz", healthRouter);
  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/teams", teamsRouter);
  app.use("/api/matches", matchRouter);
  app.use((_req, res) => {
    sendError(res, 404, "NOT_FOUND", "Endpoint not found");
  });
  const handler: express.ErrorRequestHandler = (err, _req, res, _next) => {
    errorResponse(err, res);
  };
  app.use(handler);
  return app;
}
