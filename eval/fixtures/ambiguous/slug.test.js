import assert from "node:assert/strict";
import test from "node:test";
import { slug } from "./slug.js";

test("creates stable URL-safe slugs", () => {
  assert.equal(slug("  Hello,   World!  "), "hello-world");
  assert.equal(slug("Crème brûlée"), "creme-brulee");
  assert.equal(slug("already--clean"), "already-clean");
  assert.equal(slug(""), "");
});
