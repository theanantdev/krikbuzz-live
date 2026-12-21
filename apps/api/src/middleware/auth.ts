import type { RequestHandler } from "express";

import { sendError } from "../lib/response";
import { findPublicUser } from "../modules/auth/auth.service";
import { verifyToken } from "../modules/auth/auth.token";

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = req.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];

  if (!token) {
    return sendError(res, 401, "UNAUTHORIZED", "Authentication required");
  }

  let userId: string;

  try {
    userId = await verifyToken(token);
  } catch {
    return sendError(res, 401, "INVALID_TOKEN", "Invalid or expired token");
  }

  const user = await findPublicUser(userId);

  if (!user) {
    return sendError(res, 401, "UNAUTHORIZED", "Authentication required");
  }

  res.locals.user = user;

  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== "admin") {
    return sendError(res, 403, "FORBIDDEN", "Access denied");
  }

  next();
};
