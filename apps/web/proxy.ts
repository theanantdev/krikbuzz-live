import { NextResponse, type NextRequest } from "next/server";
import { getApiBaseUrl, SESSION } from "@/lib/api-config";

function getRole(value: unknown): string | undefined {
  if (
    typeof value !== "object" ||
    value === null ||
    !("success" in value) ||
    value.success !== true ||
    !("data" in value) ||
    typeof value.data !== "object" ||
    value.data === null ||
    !("role" in value.data) ||
    typeof value.data.role !== "string"
  ) {
    return undefined;
  }

  return value.data.role;
}

function unavailable() {
  return NextResponse.json(
    { success: false, message: "Unable to verify your session right now." },
    { status: 503 },
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthPage = pathname === "/signin" || pathname === "/signup";
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");

  if (!isAuthPage && !isAdminPage) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION)?.value;

  if (!token) {
    return isAdminPage
      ? NextResponse.redirect(new URL("/signin", request.url))
      : NextResponse.next();
  }

  let response: Response;
  let role: string | undefined;

  try {
    response = await fetch(`${getApiBaseUrl()}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (response.status === 401) {
      const nextResponse = isAdminPage
        ? NextResponse.redirect(new URL("/signin", request.url))
        : NextResponse.next();
      nextResponse.cookies.delete(SESSION);
      return nextResponse;
    }

    if (!response.ok) {
      return unavailable();
    }

    role = getRole(await response.json());
  } catch {
    return unavailable();
  }

  if (role === undefined) {
    return unavailable();
  }

  if (isAdminPage && role !== "admin") {
    return NextResponse.json({ success: false, message: "Forbidden." }, { status: 403 });
  }

  if (isAuthPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/signin", "/signup", "/admin/:path*"],
};
