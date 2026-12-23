import { NextResponse, type NextRequest } from "next/server";
import { getApiBaseUrl, SESSION } from "@/lib/api-config";
import { getSafeRedirectPath } from "@/lib/redirect-path";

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

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function signInRedirect(request: NextRequest) {
  const returnTo = getSafeRedirectPath(`${request.nextUrl.pathname}${request.nextUrl.search}`);
  const signInUrl = new URL("/signin", request.url);

  if (returnTo) {
    signInUrl.searchParams.set("next", returnTo);
  }

  return NextResponse.redirect(signInUrl);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthPage = pathname === "/signin" || pathname === "/signup";
  const isAdminPage = isAdminPath(pathname);

  if (!isAuthPage && !isAdminPage) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION)?.value;

  if (!token) {
    return isAdminPage ? signInRedirect(request) : NextResponse.next();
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
      const nextResponse = isAdminPage ? signInRedirect(request) : NextResponse.next();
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
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (isAuthPage) {
    const returnTo = getSafeRedirectPath(request.nextUrl.searchParams.get("next")) ?? "/";
    const target = new URL(returnTo, request.url);

    if (isAdminPath(target.pathname) && role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.redirect(target);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/signin", "/signup", "/admin", "/admin/:path*"],
};
