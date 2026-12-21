import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { sendError } from "../lib/response";

export function validate(schema: ZodType): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return sendError(
        res,
        422,
        "VALIDATION_ERROR",
        "Invalid input",
        result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      );
    }

    req.body = result.data;

    next();
  };
}
