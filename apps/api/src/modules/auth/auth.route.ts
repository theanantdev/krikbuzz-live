import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { signupSchema, loginSchema } from "@krikbuzz/shared";

import { signup, login, me } from "./auth.controller";
import { validate } from "../../middleware/validate";
import { requireAuth } from "../../middleware/auth";

export const authRouter: Router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    code: "RATE_LIMIT_EXCEEDED",
    message: "Too many attempts. Try again later.",
  },
});

authRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

authRouter.post("/signup", authLimiter, validate(signupSchema), signup);

authRouter.post("/login", authLimiter, validate(loginSchema), login);

authRouter.get("/me", requireAuth, me);
