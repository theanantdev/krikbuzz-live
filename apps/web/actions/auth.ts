"use server";

import { redirect } from "next/navigation";
import { api, ApiFailure } from "@/lib/api.server";
import { createSession, deleteSession } from "@/lib/session";
import { getSafeRedirectPath } from "@/lib/redirect-path";
import type { AuthResponse, AuthState } from "@krikbuzz/shared";

async function authenticate(mode: "login" | "register", formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const returnTo = getSafeRedirectPath(String(formData.get("next") ?? "")) ?? "/";

  const errors: NonNullable<AuthState["errors"]> = {};

  if (mode === "register" && !name) {
    errors.name = "Name is required.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (mode === "register" && password.length < 15) {
    errors.password = "Password must contain at least 15 characters.";
  }

  if (Object.keys(errors).length) {
    return {
      success: false,
      message: "Please correct the highlighted fields.",
      errors,
    };
  }

  try {
    const endpoint = mode === "register" ? "signup" : "login";
    const result = await api<AuthResponse>(
      `/auth/${endpoint}`,
      {
        method: "POST",
        body: JSON.stringify({
          ...(mode === "register" && { name }),
          email,
          password,
        }),
      },
      false,
    );

    if (!result?.token || typeof result.token !== "string" || !result.user) {
      return {
        success: false,
        message: "Authentication failed.",
      };
    }

    await createSession(result.token, 900);
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof ApiFailure ? error.message : "Something went wrong. Please try again.",
    };
  }

  redirect(returnTo);
}

export async function loginAction(
  _previousState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  return authenticate("login", formData);
}

export async function registerAction(
  _previousState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  return authenticate("register", formData);
}

export async function logoutAction() {
  // Add backend session revocation when the API supports it.
  await deleteSession();

  redirect("/signin");
}
