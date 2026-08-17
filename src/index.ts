import type {
  BeforeAgentStartEventResult,
  ExtensionAPI,
  ExtensionCommandContext,
  ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { DEFAULT_CONFIG, loadProjectConfig } from "./config.js";
import { debugNotify } from "./debug.js";
import { isEnabled, matchFlashModel } from "./model-detect.js";
import { appendPersona, guideFor } from "./prompts.js";
import { classifyTask, isChatTask } from "./router.js";
import { initialState, restoreState, STATE_ENTRY, summarizeState } from "./state.js";
import { narrowTools, promoteTools } from "./tool-exposure.js";
import type { ActivationMode, DshConfig, InjectionRecord, SessionState } from "./types.js";

const GUIDE_MESSAGE = "dsh-routing-guide";

function copyState(state: SessionState): SessionState {
  return structuredClone(state);
}

function formatStatus(state: SessionState, config: DshConfig): string {
  const status = summarizeState(state);
  return [
    "DSH Flash routing: loaded",
    ...Object.entries(status).map(([key, value]) => `${key}: ${String(value)}`),
    `strategy: ${config.strategy}`,
    `experimental.providerPayloadRewrite: ${config.experimental.providerPayloadRewrite}`,
    `experimental.dynamicToolExposure: ${config.experimental.dynamicToolExposure}`,
    `experimental.aggressiveReinforcement: ${config.experimental.aggressiveReinforcement}`,
  ].join("\n");
}

function parseOnOff(value: string): boolean | undefined {
  if (value === "on") return true;
  if (value === "off") return false;
  return undefined;
}

export default function deepseekRoutingSuite(pi: ExtensionAPI): void {
  let config: DshConfig = structuredClone(DEFAULT_CONFIG);
  let state = initialState(config.mode, config.debug);

  const persist = (): void => {
    pi.appendEntry(STATE_ENTRY, copyState(state));
  };

  const restoreTools = (): void => {
    if (!state.originalTools) return;
    pi.setActiveTools(state.originalTools);
    state.originalTools = undefined;
  };

  const record = (entry: InjectionRecord): void => {
    state.lastRecords = [...state.lastRecords.slice(-7), entry];
  };

  pi.on("session_start", async (event, ctx) => {
    restoreTools();
    const loaded = await loadProjectConfig(ctx.cwd, ctx.isProjectTrusted());
    config = loaded.config;
    const fresh = initialState(config.mode, config.debug);
    state = event.reason === "new" ? fresh : restoreState(ctx.sessionManager.getBranch(), fresh);
    if (loaded.warning) ctx.ui.notify(`[DSH] ${loaded.warning}; using defaults`, "warning");
    debugNotify(state, ctx, `session ${event.reason}; state ${state.classified ? "restored" : "clean"}`);
  });

  pi.on("session_tree", (_event, ctx) => {
    restoreTools();
    state = restoreState(ctx.sessionManager.getBranch(), initialState(config.mode, config.debug));
    debugNotify(state, ctx, "active branch state restored");
  });

  pi.on("session_shutdown", () => {
    restoreTools();
  });

  pi.on("model_select", (event, ctx) => {
    const match = matchFlashModel(event.model, config);
    state.lastModel = match.identity;
    state.lastMatched = match.matched;
    debugNotify(state, ctx, `model ${match.matched ? "matched" : "not matched"}: ${match.identity}`);
  });

  pi.on("before_agent_start", (event, ctx): BeforeAgentStartEventResult | undefined => {
    try {
      const match = matchFlashModel(ctx.model, config);
      state.lastModel = match.identity;
      state.lastMatched = match.matched;
      state.lastRecords = [];

      if (!isEnabled(state.mode, match.matched)) {
        record({ kind: "disabled", summary: state.mode === "off" ? "mode off" : "model did not match" });
        persist();
        debugNotify(state, ctx, `routing disabled for this turn: ${state.lastRecords[0]?.summary}`);
        return undefined;
      }

      const text = event.prompt.trim();
      if (!state.classified) {
        if (isChatTask(text)) {
          state.chatStanddown = true;
          record({ kind: "disabled", summary: "conversational turn stand-down" });
          persist();
          debugNotify(state, ctx, "conversational turn: stand down");
          return undefined;
        }
        state.route = classifyTask(text);
        state.persona = state.route;
        state.classified = true;
        state.chatStanddown = false;
        debugNotify(state, ctx, `task classified: ${state.route}`);
      }

      const route = state.route;
      if (!route) return undefined;
      state.userRounds += 1;
      state.injectionCount += 1;
      record({ kind: "persona", summary: `${route} persona appended` });
      debugNotify(state, ctx, `persona injected: ${route}`);

      let systemPrompt = event.systemPrompt;
      if (config.experimental.dynamicToolExposure && !state.toolPromoted && !state.originalTools) {
        const tools = narrowTools(pi, state, route);
        // setActiveTools rebuilds Pi's base prompt synchronously. Use that new
        // prompt so selected tool descriptions and provider schemas agree.
        systemPrompt = ctx.getSystemPrompt();
        record({ kind: "tool-filter", summary: `active tools: ${tools.join(", ")}` });
        debugNotify(state, ctx, `experimental tool filter: ${tools.join(", ")}`);
      }

      let message: BeforeAgentStartEventResult["message"];
      if (route === "weak") {
        const guide = guideFor(state.userRounds, text);
        state.reinforcementCount += 1;
        state.injectionCount += 1;
        message = {
          customType: GUIDE_MESSAGE,
          content: guide.text,
          display: false,
          details: { round: state.userRounds, complex: guide.complex, boosted: guide.boosted },
        };
        record({ kind: "guide", summary: `round ${state.userRounds}, ${guide.complex ? "complex" : "simple"}${guide.boosted ? ", fresh-task" : ""}` });
        debugNotify(state, ctx, `reinforcement: turn ${state.userRounds}, ${guide.complex ? "complex" : "simple"}`);
      }

      persist();
      return { systemPrompt: appendPersona(systemPrompt, route), message };
    } catch (error) {
      restoreTools();
      ctx.ui.notify(`[DSH] routing disabled for this turn: ${(error as Error).message}`, "warning");
      return undefined;
    }
  });

  pi.on("tool_call", (_event, ctx) => {
    if (!config.experimental.dynamicToolExposure) return;
    if (promoteTools(pi, state)) {
      record({ kind: "tool-promotion", summary: "full saved tool set restored" });
      persist();
      debugNotify(state, ctx, "tool surface promoted after first tool call");
    }
  });

  pi.on("before_provider_request", (_event, ctx) => {
    if (!state.debug) return;
    const behavior = config.experimental.providerPayloadRewrite ? "requested but intentionally unsupported" : "off";
    debugNotify(state, ctx, `provider payload rewrite: ${behavior}`);
  });

  const command = async (args: string, ctx: ExtensionCommandContext): Promise<void> => {
    const tokens = args.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const action = tokens[0] ?? "status";
    if (action === "status") {
      ctx.ui.notify(formatStatus(state, config), "info");
      return;
    }
    if (action === "inspect") {
      const lines = state.lastRecords.length
        ? state.lastRecords.map((entry) => `${entry.kind}: ${entry.summary}`)
        : ["No plugin additions recorded for the latest turn."];
      ctx.ui.notify(lines.join("\n"), "info");
      return;
    }
    if (action === "debug") {
      const enabled = parseOnOff(tokens[1] ?? "");
      if (enabled === undefined) {
        ctx.ui.notify("Usage: /dsh-flash debug on|off", "warning");
        return;
      }
      state.debug = enabled;
      persist();
      ctx.ui.notify(`[DSH] debug ${enabled ? "on" : "off"}`, "info");
      return;
    }
    if (action === "on" || action === "off" || action === "auto") {
      state.mode = action as ActivationMode;
      if (action === "off") restoreTools();
      persist();
      ctx.ui.notify(`[DSH] mode ${action}`, "info");
      return;
    }
    ctx.ui.notify("Usage: /dsh-flash on|off|auto|status|inspect|debug on|off", "warning");
  };

  pi.registerCommand("dsh-flash", {
    description: "Control and inspect DeepSeek Flash routing",
    getArgumentCompletions: (prefix) => {
      const choices = ["on", "off", "auto", "status", "inspect", "debug on", "debug off"];
      return choices.filter((value) => value.startsWith(prefix)).map((value) => ({ value, label: value }));
    },
    handler: command,
  });
}
