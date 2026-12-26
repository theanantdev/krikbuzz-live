"use server";

import { api, ApiFailure } from "@/lib/api.server";

export type AskResult = { success: true; answer: string } | { success: false; message: string };

export async function askMatch(matchId: string, question: string): Promise<AskResult> {
  try {
    const response = await api<{ answer: string }>(
      `/matches/${encodeURIComponent(matchId)}/ask`,
      {
        method: "POST",
        body: JSON.stringify({ question }),
      },
      false,
    );
    return { success: true, answer: response.answer };
  } catch (error) {
    if (error instanceof ApiFailure) return { success: false, message: error.message };
    throw error;
  }
}
