import "server-only";
import { cookies } from "next/headers";
import { SESSION } from "@/lib/api-config";

export async function createSession(accessToken: string, expiresIn: number) {
  const cookieStore = await cookies();

  cookieStore.set(SESSION, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: expiresIn,
    path: "/",
  });
}

export async function getSession() {
  return (await cookies()).get(SESSION)?.value;
}

export async function deleteSession() {
  (await cookies()).delete(SESSION);
}
