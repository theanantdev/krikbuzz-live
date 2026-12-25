import { z } from "zod";
import type { MatchBall } from "../matches/match.schema";
import { askModel, llmEnabled } from "./llm";
export function ballLines(ball: MatchBall): string[] {
  const names = `${ball.bowlerName} to ${ball.batterName}`;
  const outcome = ball.wicket
    ? "wicket"
    : ball.outcome === "wide"
      ? "wide, one extra"
      : ball.outcome === "no_ball"
        ? "no ball, one extra"
        : ball.runs === 0
          ? "dot ball"
          : ball.runs === 4
            ? "four runs"
            : ball.runs === 6
              ? "six runs"
              : `${ball.runs} run${ball.runs === 1 ? "" : "s"}`;
  return [
    `${names} — ${outcome}.`,
    `${outcome.charAt(0).toUpperCase() + outcome.slice(1)} for ${ball.batterName}, facing ${ball.bowlerName}.`,
    `${names}: ${outcome}. Score ${ball.scoreboard.runs}/${ball.scoreboard.wickets}.`,
  ];
}
export async function selectCommentary(ball: MatchBall) {
  const choices = ballLines(ball);
  if (llmEnabled) {
    try {
      const { index } = z
        .object({
          index: z
            .number()
            .int()
            .min(0)
            .max(choices.length - 1),
        })
        .parse(
          await askModel(
            'Select the most engaging accurate one-line cricket commentary. All candidates are grounded in the current delivery. Return JSON {"index":0|1|2}; never add any other facts.',
            { choices, outcome: ball.outcome, score: ball.scoreboard },
          ),
        );
      return { line: choices[index] ?? choices[0] ?? "Delivery complete.", source: "llm" as const };
    } catch {
      /* deterministic ground truth fallback */
    }
  }
  return {
    line: choices[ball.seq % choices.length] ?? choices[0] ?? "Delivery complete.",
    source: "fallback" as const,
  };
}
export async function selectSummary(facts: string[]) {
  if (llmEnabled) {
    try {
      const { indices } = z
        .object({
          indices: z
            .array(
              z
                .number()
                .int()
                .min(0)
                .max(facts.length - 1),
            )
            .length(3)
            .refine((v) => new Set(v).size === 3),
        })
        .parse(
          await askModel(
            'Select three distinct important innings highlights from these verified facts. Return JSON {"indices":[0,1,2]} using valid indices only.',
            { facts },
          ),
        );
      return { highlights: indices.map((i) => facts[i]!), source: "llm" as const };
    } catch {
      /* fallback */
    }
  }
  return { highlights: facts.slice(0, 3), source: "fallback" as const };
}
