import express, { type Express } from "express";
import helmet from "helmet";
import cors from "cors";

export const allowedOrigins = new Set(
  (process.env.WEB_ORIGINS ?? "http://localhost:3000,http://127.0.0.1:3000")
    .split(",")
    .map((origin) => origin.trim()),
);

export function setupSecurity(app: Express) {
  app.disable("x-powered-by");

  app.use(helmet());

  app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin && !allowedOrigins.has(origin)) {
      return res.status(403).json({
        message: "Origin not allowed",
      });
    }

    next();
  });

  app.use(
    cors({
      origin: [...allowedOrigins],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization"],
      credentials: false,
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: "32kb", strict: true }));
}
