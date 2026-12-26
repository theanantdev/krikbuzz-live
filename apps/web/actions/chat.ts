"use server";

import type { ChatMessage } from "@krikbuzz/shared";
import { api, ApiFailure } from "@/lib/api.server";

export type ChatResult =
  { success: true; message: ChatMessage } | { success: false; message: string };

export async function sendMatchChat(matchId: string, text: string): Promise<ChatResult> {
  try {
    const response = await api<{ message: ChatMessage }>(
      `/matches/${encodeURIComponent(matchId)}/chat`,
      {
        method: "POST",
        body: JSON.stringify({ text }),
      },
    );
    return { success: true, message: response.message };
  } catch (error) {
    if (error instanceof ApiFailure) return { success: false, message: error.message };
    throw error;
  }
}
