const obviousAbuse =
  /\b(fuck(?:ing)?|bitch|asshole|idiot|stupid|chutiya|madarchod|bhenchod|bastard|kill yourself|go die|hate you|moron|dumbass)\b/iu;
export function isObviouslyAbusive(text: string) {
  const normalized = text
    .normalize("NFKC")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ");
  return obviousAbuse.test(normalized);
}
