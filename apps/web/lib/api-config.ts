export const SESSION = "krikbuzz_session";

export function getApiBaseUrl() {
  return (process.env.API_BASE_URL ?? "http://localhost:8080")
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");
}
