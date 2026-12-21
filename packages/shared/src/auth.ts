import { z } from "zod";
export const signupSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(255),
  name: z.string().trim().min(2).max(100),
  password: z.string().min(5).max(128),
});
export const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(5).max(128),
});
export const publicUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  role: z.enum(["fan", "admin"]),
});
export const authSuccessSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: z.object({
    user: publicUserSchema,
    accessToken: z.string(),
    expiresIn: z.number().int().positive(),
  }),
});
export const currentUserResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: publicUserSchema,
});
export const apiErrorSchema = z.object({
  success: z.literal(false),
  code: z.string(),
  message: z.string(),
});

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    accessToken: string;
    expiresIn: number;
  };
}

export interface AuthState {
  success: boolean;
  message: string;
  errors?: {
    name?: string;
    email?: string;
    password?: string;
  };
}
export type PublicUser = z.infer<typeof publicUserSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
