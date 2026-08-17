import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { Route, SessionState } from "./types.js";

const CORE: Record<Route, Set<string>> = {
  spec: new Set(["read", "grep", "find", "ls", "edit", "bash"]),
  mixed: new Set(["read", "grep", "find", "ls", "edit", "write", "bash"]),
  weak: new Set(["read", "edit", "write", "bash"]),
  react: new Set(["read", "edit", "write", "bash"]),
};

export function narrowTools(pi: ExtensionAPI, state: SessionState, route: Route): string[] {
  if (state.toolPromoted || state.originalTools) return pi.getActiveTools();
  const original = pi.getActiveTools();
  const core = CORE[route];
  const narrowed = original.filter((name) => core.has(name));
  if (narrowed.length === 0) return original;
  state.originalTools = [...original];
  pi.setActiveTools(narrowed);
  return narrowed;
}

export function promoteTools(pi: ExtensionAPI, state: SessionState): boolean {
  if (!state.originalTools || state.toolPromoted) return false;
  pi.setActiveTools(state.originalTools);
  state.originalTools = undefined;
  state.toolPromoted = true;
  return true;
}
