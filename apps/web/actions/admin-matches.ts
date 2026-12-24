"use server";

import { api, ApiFailure } from "@/lib/api.server";
import type {
  AdminBall,
  AdminMatch,
  BallOutcome,
  MatchControlInput,
  ScheduleMatchInput,
} from "@/lib/admin-match-types";

export type MatchUpdatesResult =
  { success: true; match: AdminMatch; balls: AdminBall[] } | { success: false; message: string };

export type MatchMutationResult =
  { success: true; message: string; matchId?: string } | { success: false; message: string };

export async function getAdminMatchUpdates(
  matchId: string,
  since: number,
): Promise<MatchUpdatesResult> {
  try {
    const encodedId = encodeURIComponent(matchId);
    const [matchResponse, ballsResponse] = await Promise.all([
      api<{ match: AdminMatch }>(`/matches/${encodedId}`),
      api<{ balls: AdminBall[] }>(`/matches/${encodedId}/balls?since=${since}`),
    ]);

    return {
      success: true,
      match: matchResponse.match,
      balls: ballsResponse.balls,
    };
  } catch (error) {
    if (error instanceof ApiFailure) {
      return { success: false, message: error.message };
    }

    throw error;
  }
}

async function postMatchCommand(path: string, body: unknown): Promise<MatchMutationResult> {
  try {
    const response = await api<{
      success: true;
      message: string;
      data?: { id?: string };
    }>(path, {
      method: "POST",
      body: JSON.stringify(body),
    });

    return {
      success: true,
      message: response.message,
      ...(response.data?.id ? { matchId: response.data.id } : {}),
    };
  } catch (error) {
    if (error instanceof ApiFailure) {
      return { success: false, message: error.message };
    }

    throw error;
  }
}

export async function scheduleAdminMatch(input: ScheduleMatchInput): Promise<MatchMutationResult> {
  return postMatchCommand("/matches", input);
}

export async function controlAdminMatch(
  matchId: string,
  input: MatchControlInput,
): Promise<MatchMutationResult> {
  return postMatchCommand(`/matches/${encodeURIComponent(matchId)}/control`, input);
}

export async function simulateAdminDelivery(
  matchId: string,
  outcome?: BallOutcome,
): Promise<MatchMutationResult> {
  return postMatchCommand(
    `/matches/${encodeURIComponent(matchId)}/simulate`,
    outcome ? { outcome } : {},
  );
}
