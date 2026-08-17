import { isComplexTask } from "./router.js";
import type { Route } from "./types.js";

// MIT-licensed upstream prompt text from dsh-mode-boost lib/core.js.
const PERSONAS: Record<Route, string> = {
  spec: "You are a helpful software engineer assistant.",
  mixed: "You are a helpful software engineer assistant.\nWork directly: prefer writing or editing code over describing plans. Verify your changes by reading and running them.",
  react: "You are a hands-on software engineer who delivers working output fast.\nWork directly: write or edit code, then verify it by reading and running. Keep the loop tight - produce, verify, fix - and do not build test harnesses, scaffolding, or ceremony the user did not ask for. Finish with a usable deliverable and a short summary.",
  weak: "You are a helpful assistant.\nBefore acting, decide the task type (build or fix) and adopt the matching style: build -> hands-on production; fix -> inspect-and-plan.\nBefore acting, briefly review what you have already done in this session and continue from where you left off; do not repeat completed steps. Do not run environment checks (echo, whoami, uname, node --version, date) or exhaustive grep/glob scans.\nThink deeply first, then produce.",
};

const BASE = "Router: classify this task (build or fix) now, then adopt the matching style - build: direct production; fix: inspect-first.";
const BOOST = "Router: this is a NEW task, different from the previous ones. Classify it fresh (build or fix) and adopt the matching style - build: direct production; fix: inspect-first. Do not follow the previous task's style.";
const COMMIT = " Think deeply first, then commit and act.";
const DEEP = " Think deeply about the architecture, edge cases, and integration points. Do not spend reasoning on the environment or tooling. Produce when your information is complete.";

export function personaFor(route: Route): string {
  return PERSONAS[route];
}

export function guideFor(round: number, text: string): { text: string; complex: boolean; boosted: boolean } {
  const complex = isComplexTask(text);
  const boosted = round >= 3;
  return { text: (boosted ? BOOST : BASE) + (complex ? DEEP : COMMIT), complex, boosted };
}

export function appendPersona(systemPrompt: string, route: Route): string {
  return `${systemPrompt}\n\n## DSH Flash routing persona\n\n${personaFor(route)}`;
}
