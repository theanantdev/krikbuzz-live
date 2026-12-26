import assert from "node:assert/strict";
import { test } from "node:test";
import { localIntent, resolveClassifiedIntent } from "../src/modules/ai/intent";

test("local Ask the match queries recognize supported match statistics", () => {
  assert.equal(localIntent("Who is the top scorer?"), "top_scorer");
  assert.equal(localIntent("What is the current score?"), "score");
  assert.equal(localIntent("Will they win tomorrow?"), "unsupported");
});

test("LLM classification expands natural phrasing but cannot override a known local intent", () => {
  assert.equal(resolveClassifiedIntent("unsupported", "top_scorer"), "top_scorer");
  assert.equal(resolveClassifiedIntent("score", "score"), "score");
  assert.equal(resolveClassifiedIntent("score", "result"), "unsupported");
});
