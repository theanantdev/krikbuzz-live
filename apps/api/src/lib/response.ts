import type { Response } from "express";
import { ZodError } from "zod";
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return res.status(status).json({ success: false, code, message, details });
}
export function errorResponse(error: unknown, res: Response) {
  if (error instanceof ApiError) return sendError(res, error.status, error.code, error.message);
  if (error instanceof ZodError)
    return sendError(res, 422, "VALIDATION_ERROR", error.issues.map((x) => x.message).join("; "));
  if (typeof error === "object" && error !== null && "status" in error) {
    if (error.status === 400) return sendError(res, 400, "INVALID_JSON", "Invalid JSON body");
    if (error.status === 413) return sendError(res, 413, "BODY_TOO_LARGE", "Request too large");
  }
  console.error("Unexpected API error", error);
  return sendError(res, 500, "INTERNAL_ERROR", "Internal server error");
}
