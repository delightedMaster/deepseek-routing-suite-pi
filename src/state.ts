import type { ActivationMode, SessionState } from "./types.js";

export const STATE_ENTRY = "dsh-routing-state";

export function initialState(mode: ActivationMode = "auto", debug = false): SessionState {
  return {
    version: 1,
    mode,
    debug,
    classified: false,
    chatStanddown: false,
    userRounds: 0,
    injectionCount: 0,
    reinforcementCount: 0,
    toolPromoted: false,
    lastMatched: false,
    lastRecords: [],
  };
}

export function snapshotState(state: SessionState): SessionState {
  const snapshot = structuredClone(state);
  // Tool names belong to the live runtime and are not needed for resume.
  snapshot.originalTools = undefined;
  return snapshot;
}

function validState(value: unknown): value is SessionState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<SessionState>;
  return state.version === 1 && (state.mode === "auto" || state.mode === "on" || state.mode === "off") && typeof state.classified === "boolean";
}

export function restoreState(entries: readonly unknown[], fallback: SessionState): SessionState {
  let restored = fallback;
  for (const entry of entries) {
    const candidate = entry as { type?: string; customType?: string; data?: unknown };
    if (candidate.type === "custom" && candidate.customType === STATE_ENTRY && validState(candidate.data)) {
      restored = structuredClone(candidate.data);
      // Active tool names belong to one live Pi runtime and may change on reload.
      restored.originalTools = undefined;
    }
  }
  return restored;
}

export function summarizeState(state: SessionState): Record<string, unknown> {
  return {
    mode: state.mode,
    debug: state.debug,
    route: state.route ?? "unclassified",
    persona: state.persona ?? "none",
    classified: state.classified,
    chatStanddown: state.chatStanddown,
    userRounds: state.userRounds,
    injectionCount: state.injectionCount,
    reinforcementCount: state.reinforcementCount,
    toolPromoted: state.toolPromoted,
    lastModel: state.lastModel ?? "none",
    lastMatched: state.lastMatched,
  };
}
