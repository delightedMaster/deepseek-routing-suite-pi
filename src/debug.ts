import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { SessionState } from "./types.js";

export function debugNotify(state: SessionState, ctx: ExtensionContext, message: string): void {
  if (!state.debug) return;
  ctx.ui.notify(`[DSH] ${message}`, "info");
}
