import type { RequestHandler, ErrorRequestHandler } from "express";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Payload too large",
    });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON",
    });
  }

  const status = error.status;

  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return res.status(status).json({
      message: "Invalid request",
    });
  }

  console.error("Internal server error");
  console.log(error);

  res.status(500).json({
    message: "Internal server error",
    error: error,
  });
};
