import { cookies } from "next/headers";

export const SESSION = "krikbuzz_session";

export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiFailure";
  }
}

export async function api<T>(path: string, options: RequestInit = {}, auth = true): Promise<T> {
  const token = auth ? (await cookies()).get(SESSION)?.value : undefined;

  if (auth && !token) {
    throw new ApiFailure(401, "Sign in to continue.");
  }

  const base = (process.env.API_BASE_URL ?? "http://localhost:8080")
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const response = await fetch(`${base}/api${path}`, {
      ...options,
      headers,
      cache: "no-store",
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(12000)])
        : AbortSignal.timeout(12000),
    });

    const body = await response.json().catch(() => null);

    if (!response.ok) {
      throw new ApiFailure(response.status, body?.message ?? "Request failed");
    }

    return body as T;
  } catch (error) {
    if (error instanceof ApiFailure) throw error;

    if (error instanceof Error && error.name === "TimeoutError") {
      throw new ApiFailure(504, "Request timed out.");
    }

    throw new ApiFailure(503, "Unable to connect to the server.");
  }
}
