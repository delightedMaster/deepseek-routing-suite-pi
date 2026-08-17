import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CONFIG, parseConfig } from "../src/config.js";
import { isEnabled, matchFlashModel } from "../src/model-detect.js";

test("config merges safe defaults and validates flags", () => {
  const config = parseConfig({ mode: "on", experimental: { dynamicToolExposure: true } });
  assert.equal(config.mode, "on");
  assert.equal(config.experimental.dynamicToolExposure, true);
  assert.equal(config.experimental.providerPayloadRewrite, false);
  assert.throws(() => parseConfig({ mode: "sometimes" }), /mode/);
  assert.throws(() => parseConfig({ modelPatterns: [""] }), /modelPatterns/);
});

test("model detection checks id, name, relay identity, wildcard, and force", () => {
  const direct = matchFlashModel({ provider: "deepseek", id: "deepseek-v4-flash", name: "V4 Flash" }, DEFAULT_CONFIG);
  assert.equal(direct.matched, true);
  const relayConfig = parseConfig({ modelPatterns: ["my-relay/deepseek-v4-*"] });
  assert.equal(matchFlashModel({ provider: "my-relay", id: "deepseek-v4-flash" }, relayConfig).matched, true);
  assert.equal(matchFlashModel({ provider: "anthropic", id: "claude-sonnet" }, DEFAULT_CONFIG).matched, false);
  const forced = parseConfig({ forceModelFamily: "deepseek-v4-flash" });
  assert.equal(matchFlashModel({ provider: "relay", id: "renamed" }, forced).forced, true);
});

test("activation modes are explicit", () => {
  assert.equal(isEnabled("auto", true), true);
  assert.equal(isEnabled("auto", false), false);
  assert.equal(isEnabled("on", false), true);
  assert.equal(isEnabled("off", true), false);
});
