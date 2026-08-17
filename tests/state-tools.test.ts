import assert from "node:assert/strict";
import test from "node:test";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { initialState, restoreState, snapshotState, STATE_ENTRY } from "../src/state.js";
import { narrowTools, promoteTools } from "../src/tool-exposure.js";

test("state restores only the latest snapshot supplied by active branch", () => {
  const older = { ...initialState(), classified: true, route: "spec" as const };
  const newer = { ...older, route: "weak" as const, userRounds: 3, originalTools: ["stale"] };
  const restored = restoreState([
    { type: "custom", customType: STATE_ENTRY, data: older },
    { type: "custom", customType: STATE_ENTRY, data: newer },
  ], initialState());
  assert.equal(restored.route, "weak");
  assert.equal(restored.userRounds, 3);
  assert.equal(restored.originalTools, undefined);
});

test("experimental tool exposure saves and restores the exact live set", () => {
  let active = ["read", "write", "bash", "custom-mcp"];
  const pi = {
    getActiveTools: () => [...active],
    setActiveTools: (names: string[]) => { active = [...names]; },
  } as unknown as ExtensionAPI;
  const state = initialState();
  assert.deepEqual(narrowTools(pi, state, "weak"), ["read", "write", "bash"]);
  assert.deepEqual(active, ["read", "write", "bash"]);
  assert.equal(promoteTools(pi, state), true);
  assert.deepEqual(active, ["read", "write", "bash", "custom-mcp"]);
  assert.equal(state.toolPromoted, true);
});

test("persisted state excludes transient tool names", () => {
  const state = { ...initialState(), originalTools: ["read", "custom-mcp"] };
  const snapshot = snapshotState(state);
  assert.equal(snapshot.originalTools, undefined);
  assert.deepEqual(state.originalTools, ["read", "custom-mcp"]);
});
