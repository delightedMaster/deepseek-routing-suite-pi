import assert from "node:assert/strict";
import test from "node:test";
import { classifyTask, isChatTask, isComplexTask } from "../src/router.js";
import { appendPersona, guideFor, personaFor } from "../src/prompts.js";

test("classifier reproduces upstream stable bands", () => {
  assert.equal(classifyTask("build a new web app"), "react");
  assert.equal(classifyTask("debug and fix the broken app"), "spec");
  assert.equal(classifyTask("explain the tradeoff"), "weak");
  assert.equal(classifyTask("build then fix"), "weak");
});

test("chat and complexity heuristics match the source behavior", () => {
  assert.equal(isChatTask("hello!"), true);
  assert.equal(isChatTask("take a look"), true);
  assert.equal(isChatTask("build a CLI"), false);
  assert.equal(isComplexTask("refactor this module"), true);
  assert.equal(isComplexTask("x".repeat(121)), true);
  assert.equal(isComplexTask("fix typo"), false);
});

test("weak persona contains review, anti-drift, and convergence anchors", () => {
  const persona = personaFor("weak");
  assert.match(persona, /review what you have already done/);
  assert.match(persona, /do not repeat completed steps/);
  assert.match(persona, /Think deeply first, then produce/);
});

test("guide boosts from round three and dispatches by complexity", () => {
  const first = guideFor(1, "small task");
  assert.equal(first.boosted, false);
  assert.match(first.text, /commit and act/);
  const third = guideFor(3, "analyze the architecture");
  assert.equal(third.boosted, true);
  assert.equal(third.complex, true);
  assert.match(third.text, /NEW task/);
  assert.match(third.text, /integration points/);
  assert.doesNotMatch(third.text, /End each reasoning block/);
});

test("persona appends without replacing Pi rules", () => {
  const result = appendPersona("PROJECT RULES", "spec");
  assert.match(result, /^PROJECT RULES/);
  assert.match(result, /helpful software engineer/);
});
