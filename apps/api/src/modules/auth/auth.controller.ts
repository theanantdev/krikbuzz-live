import type { RequestHandler } from "express";

import {
  authSuccessSchema,
  publicUserSchema,
  type SignupInput,
  type LoginInput,
} from "@krikbuzz/shared";

import { registerUser, loginUser } from "./auth.service";
import { generateToken } from "./auth.token";
import { sendError } from "../../lib/response";

export const signup: RequestHandler = async (req, res) => {
  const input: SignupInput = req.body;

  const user = await registerUser(input);

  if (!user) {
    return sendError(
      res,
      409,
      "EMAIL_ALREADY_REGISTERED",
      "An account with this email already exists. Please sign in instead.",
    );
  }

  const accessToken = await generateToken(user.id);

  return res.status(201).json(
    authSuccessSchema.parse({
      success: true,
      message: "Registration successful",
      data: {
        user,
        accessToken,
        expiresIn: 900,
      },
    }),
  );
};

export const login: RequestHandler = async (req, res) => {
  const input: LoginInput = req.body;

  const user = await loginUser(input);

  if (!user) {
    return sendError(res, 401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const accessToken = await generateToken(user.id);

  return res.status(200).json(
    authSuccessSchema.parse({
      success: true,
      message: "Login successful",
      data: {
        user,
        accessToken,
        expiresIn: 900,
      },
    }),
  );
};

export const me: RequestHandler = (_req, res) => {
  return res.status(200).json({
    success: true,
    message: "User retrieved successfully",
    data: publicUserSchema.parse(res.locals.user),
  });
};
