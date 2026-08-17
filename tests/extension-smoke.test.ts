import assert from "node:assert/strict";
import test from "node:test";
import deepseekRoutingSuite from "../src/index.js";

type Handler = (event: any, context: any) => any;

function harness(model: any) {
  const handlers = new Map<string, Handler[]>();
  const commands = new Map<string, any>();
  const entries: any[] = [];
  const notices: string[] = [];
  let activeTools = ["read", "write", "bash", "custom"];
  const pi: any = {
    on(name: string, handler: Handler) {
      handlers.set(name, [...(handlers.get(name) ?? []), handler]);
    },
    registerCommand(name: string, command: any) { commands.set(name, command); },
    appendEntry(customType: string, data: any) { entries.push({ type: "custom", customType, data }); },
    getActiveTools: () => [...activeTools],
    setActiveTools: (tools: string[]) => { activeTools = [...tools]; },
  };
  const context: any = {
    cwd: process.cwd(),
    model,
    isProjectTrusted: () => false,
    sessionManager: { getBranch: () => [...entries] },
    ui: { notify: (message: string) => notices.push(message) },
  };
  deepseekRoutingSuite(pi);
  const emit = async (name: string, event: any) => {
    let result: any;
    for (const handler of handlers.get(name) ?? []) result = await handler(event, context);
    return result;
  };
  return { emit, commands, context, entries, notices, getTools: () => activeTools };
}

test("non-Flash model remains untouched in auto mode", async () => {
  const app = harness({ provider: "anthropic", id: "claude-sonnet", name: "Claude" });
  await app.emit("session_start", { reason: "new" });
  const result = await app.emit("before_agent_start", { prompt: "build an app", systemPrompt: "PI" });
  assert.equal(result, undefined);
  assert.equal(app.entries.at(-1).data.lastMatched, false);
});

test("Flash route injects persona and weak near-field guidance", async () => {
  const app = harness({ provider: "relay", id: "deepseek-v4-flash", name: "Flash" });
  await app.emit("session_start", { reason: "new" });
  const result = await app.emit("before_agent_start", { prompt: "Compare these approaches and explain the tradeoffs", systemPrompt: "PI RULES" });
  assert.match(result.systemPrompt, /^PI RULES/);
  assert.equal(result.message.customType, "dsh-routing-guide");
  assert.equal(result.message.display, false);
  assert.equal(app.entries.at(-1).data.route, "weak");
  assert.equal(app.entries.at(-1).data.injectionCount, 2);
});

test("a greeting stands down for one turn, then a real task classifies", async () => {
  const app = harness({ provider: "deepseek", id: "deepseek-v4-flash", name: "Flash" });
  await app.emit("session_start", { reason: "new" });
  assert.equal(await app.emit("before_agent_start", { prompt: "hello", systemPrompt: "PI" }), undefined);
  const result = await app.emit("before_agent_start", { prompt: "build a CLI", systemPrompt: "PI" });
  assert.match(result.systemPrompt, /hands-on software engineer/);
  assert.equal(app.entries.at(-1).data.route, "react");
});

test("command changes mode and status is observable", async () => {
  const app = harness({ provider: "other", id: "renamed", name: "Model" });
  await app.emit("session_start", { reason: "new" });
  const command = app.commands.get("dsh-flash");
  await command.handler("on", app.context);
  const result = await app.emit("before_agent_start", { prompt: "build a CLI", systemPrompt: "PI" });
  assert.match(result.systemPrompt, /hands-on software engineer/);
  await command.handler("status", app.context);
  assert.match(app.notices.at(-1) ?? "", /mode: on/);
  assert.match(app.notices.at(-1) ?? "", /route: react/);
});
