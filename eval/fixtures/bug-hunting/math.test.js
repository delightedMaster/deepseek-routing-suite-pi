import assert from "node:assert/strict";
import test from "node:test";
import { clamp, mean, unique } from "./math.js";

test("mean handles normal and empty lists", () => {
  assert.equal(mean([2, 4, 6]), 4);
  assert.equal(mean([]), 0);
});

test("clamp respects both bounds", () => {
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(clamp(12, 0, 10), 10);
});

test("unique preserves first occurrence order", () => {
  assert.deepEqual(unique([3, 1, 3, 2, 1]), [3, 1, 2]);
});
