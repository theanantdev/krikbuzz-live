import { env } from "../../config/env.config";
export const llmEnabled = Boolean(env.LLM_API_KEY);
export async function askModel(system: string, data: unknown): Promise<unknown> {
  if (!llmEnabled) throw new Error("LLM not configured");
  const response = await fetch(env.LLM_BASE_URL.replace(/\/+$/, "") + "/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.LLM_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.LLM_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(data) },
      ],
      temperature: 0,
      max_tokens: 220,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`LLM HTTP ${response.status}`);
  const result = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return JSON.parse(result.choices?.[0]?.message?.content ?? "");
}
