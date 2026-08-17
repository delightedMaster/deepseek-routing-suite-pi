import { spawn } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

interface EvalTask {
  id: string;
  category: string;
  fixture: string;
  prompt: string;
  verify: string[];
}

interface RunResult {
  task: string;
  category: string;
  arm: "control" | "plugin";
  repetition: number;
  success: boolean;
  testsPassed: boolean;
  toolCalls: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  totalRequests: number;
  timeMs: number;
  cacheReadTokens: number | null;
  falsePositives: null;
  humanScore: null;
  exitCode: number | null;
  verifyExitCode: number | null;
  timedOut: boolean;
  outputFile: string;
  workDir: string;
}

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const resultRoot = join(here, "results");
const workRoot = join(resultRoot, "work");
const extension = join(root, "src", "index.ts");
const piEntry = fileURLToPath(import.meta.resolve("@earendil-works/pi-coding-agent"));
const piCli = join(dirname(piEntry), "cli.js");

function arg(name: string, fallback?: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

function run(command: string, args: string[], cwd: string, timeoutMs = 30_000): Promise<{ code: number | null; stdout: string; stderr: string; timeMs: number; timedOut: boolean }> {
  return new Promise((done) => {
    const started = performance.now();
    const child = spawn(command, args, { cwd, shell: false, env: process.env });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;
    child.stdout.on("data", (chunk) => { stdout += String(chunk); });
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === "win32" && child.pid) {
        spawn("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        child.kill("SIGKILL");
      }
    }, timeoutMs);
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done({ code, stdout, stderr, timeMs: Math.round(performance.now() - started), timedOut });
    });
    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done({ code: null, stdout, stderr: `${stderr}${error.message}\n`, timeMs: Math.round(performance.now() - started), timedOut });
    });
  });
}

function objects(text: string): any[] {
  return text.split(/\r?\n/).filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
}

function walk(value: unknown, visit: (object: Record<string, unknown>) => void): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit);
    return;
  }
  visit(value as Record<string, unknown>);
  for (const item of Object.values(value)) walk(item, visit);
}

function metrics(events: any[]): { toolCalls: number; inputTokens: number | null; outputTokens: number | null; cacheReadTokens: number | null; requests: number } {
  const toolCalls = events.filter((event) => event.type === "tool_execution_start").length;
  const completed = events.filter((event) => event.type === "message_end" && event.message?.role === "assistant");
  let input = 0;
  let output = 0;
  let cache = 0;
  for (const event of completed) {
    const usage = event.message?.usage as Record<string, unknown> | undefined;
    if (!usage) continue;
    const read = (keys: string[]): number => {
      for (const key of keys) if (typeof usage[key] === "number") return usage[key] as number;
      return 0;
    };
    input += read(["input", "inputTokens", "prompt_tokens"]);
    output += read(["output", "outputTokens", "completion_tokens"]);
    cache += read(["cacheRead", "cacheReadTokens", "cached_tokens"]);
  }
  return {
    toolCalls,
    inputTokens: completed.length ? input : null,
    outputTokens: completed.length ? output : null,
    cacheReadTokens: completed.length ? cache : null,
    requests: completed.length,
  };
}

async function main(): Promise<void> {
  const repeat = Number(arg("--repeat", "2"));
  const selected = arg("--case");
  const timeoutMs = Number(arg("--timeout-ms", "180000"));
  const arms = (arg("--arm", "control,plugin") ?? "").split(",") as Array<"control" | "plugin">;
  const tasks = JSON.parse(await readFile(join(here, "tasks.json"), "utf8")) as EvalTask[];
  const chosen = selected ? tasks.filter((task) => task.id === selected) : tasks;
  if (chosen.length === 0) throw new Error(`unknown case: ${selected}`);
  if (!Number.isInteger(repeat) || repeat < 1) throw new Error("--repeat must be a positive integer");
  await mkdir(workRoot, { recursive: true });
  const results: RunResult[] = [];

  for (const task of chosen) {
    for (let repetition = 1; repetition <= repeat; repetition += 1) {
      for (const arm of arms) {
        if (arm !== "control" && arm !== "plugin") throw new Error(`unknown arm: ${arm}`);
        const workDir = join(workRoot, `${task.id}-${arm}-${repetition}`);
        await rm(workDir, { recursive: true, force: true });
        await cp(join(here, "fixtures", task.fixture), workDir, { recursive: true });
        const args = [
          "--mode", "json", "--print", "--no-session", "--no-extensions",
          "--no-skills", "--no-prompt-templates", "--no-context-files", "--no-approve",
          "--model", "deepseek/deepseek-v4-flash", "--thinking", "max",
        ];
        if (arm === "plugin") args.push("--extension", extension);
        args.push(task.prompt);
        process.stdout.write(`${task.id} ${arm} repetition ${repetition}...\n`);
        const agent = await run(process.execPath, [piCli, ...args], workDir, timeoutMs);
        const outputFile = join(resultRoot, `${task.id}-${arm}-${repetition}.jsonl`);
        await writeFile(outputFile, agent.stdout + (agent.stderr ? `${JSON.stringify({ type: "runner_stderr", text: agent.stderr })}\n` : ""));
        const verifyCommand = task.verify[0] === "node" ? process.execPath : task.verify[0]!;
        const verify = await run(verifyCommand, task.verify.slice(1), workDir, 30_000);
        await writeFile(join(resultRoot, `${task.id}-${arm}-${repetition}.verify.txt`), verify.stdout + verify.stderr);
        const measured = metrics(objects(agent.stdout));
        results.push({
          task: task.id,
          category: task.category,
          arm,
          repetition,
          success: agent.code === 0 && verify.code === 0,
          testsPassed: verify.code === 0,
          toolCalls: measured.toolCalls,
          inputTokens: measured.inputTokens,
          outputTokens: measured.outputTokens,
          totalRequests: measured.requests,
          timeMs: agent.timeMs,
          cacheReadTokens: measured.cacheReadTokens,
          falsePositives: null,
          humanScore: null,
          exitCode: agent.code,
          verifyExitCode: verify.code,
          timedOut: agent.timedOut,
          outputFile: basename(outputFile),
          workDir: resolve(workDir),
        });
      }
    }
  }
  const summaryPath = join(resultRoot, "summary.json");
  await writeFile(summaryPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), model: "deepseek/deepseek-v4-flash", thinking: "max", results }, null, 2)}\n`);
  process.stdout.write(`wrote ${summaryPath}\n`);
}

await main();
