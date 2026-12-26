export const SESSION = "krikbuzz_session";

export function getApiBaseUrl() {
  return (process.env.API_BASE_URL ?? "http://localhost:8080")
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");
}

export function getApiWebSocketUrl() {
  const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? getApiBaseUrl())
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");
  return baseUrl.replace(/^http:/, "ws:").replace(/^https:/, "wss:");
}
