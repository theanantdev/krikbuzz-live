const redirectOrigin = "https://krikbuzz.invalid";

export function getSafeRedirectPath(value: string | null | undefined): string | null {
  if (!value?.startsWith("/")) {
    return null;
  }

  try {
    const target = new URL(value, redirectOrigin);
    if (
      target.origin !== redirectOrigin ||
      target.pathname === "/signin" ||
      target.pathname === "/signup"
    ) {
      return null;
    }

    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}
