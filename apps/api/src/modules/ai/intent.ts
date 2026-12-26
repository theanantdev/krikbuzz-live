export const intents = [
  "top_scorer",
  "top_bowler",
  "score",
  "run_rate",
  "wickets",
  "overs",
  "sixes",
  "fours",
  "target",
  "result",
  "unsupported",
] as const;
export type Intent = (typeof intents)[number];
export const refusal =
  "I can only answer using the stored data from this match. That information is not available.";
export function resolveClassifiedIntent(local: Intent, classified: Intent): Intent {
  return local === "unsupported" || classified === local ? classified : "unsupported";
}

export function localIntent(question: string): Intent {
  const q = question
    .toLowerCase()
    .trim()
    .replace(/[?.!]+$/, "")
    .replace(/\s+(?:in this match|so far|right now)$/, "")
    .trim();
  const rules: readonly [Intent, RegExp][] = [
    [
      "top_scorer",
      /^(?:(?:who is|who was) (?:the )?)?(?:top scorer|top batter|highest scorer|leading run scorer)$|^who (?:has scored|scored|has) (?:the )?most runs$/,
    ],
    [
      "top_bowler",
      /^(?:(?:who is|who was) (?:the )?)?(?:top bowler|best bowler|leading wicket taker)$|^who (?:has taken|took|has) (?:the )?most wickets$/,
    ],
    ["run_rate", /^(?:what(?:'s| is) (?:the )?)?(?:current )?(?:run rate|crr)$/],
    [
      "target",
      /^(?:what(?:'s| is) (?:the )?)?(?:chase )?target$|^how many runs (?:are )?needed to win$/,
    ],
    ["result", /^(?:who won|who is winning|winner|result|match result|what is the result)$/],
    ["sixes", /^(?:how many |number of |total )?sixes(?: hit| scored)?$/],
    ["fours", /^(?:how many |number of |total )?fours(?: hit| scored)?$/],
    ["wickets", /^(?:how many |number of |total )?wickets(?: lost| fallen)?$|^wicket count$/],
    ["overs", /^(?:how many |number of |total )?overs(?: bowled)?$|^current over$/],
    [
      "score",
      /^(?:what(?:'s| is) (?:the )?)?(?:current |match |live )?score$|^(?:how many |what are the )?total runs$/,
    ],
  ];
  return rules.find(([, pattern]) => pattern.test(q))?.[0] ?? "unsupported";
}
