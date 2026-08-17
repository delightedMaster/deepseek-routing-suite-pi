import type { DshConfig, MatchResult, ModelIdentity } from "./types.js";

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function patternMatches(pattern: string, candidate: string): boolean {
  const expression = pattern.split("*").map(escapeRegex).join(".*");
  return new RegExp(`^${expression}$`, "i").test(candidate) || candidate.toLowerCase().includes(pattern.toLowerCase());
}

export function modelIdentity(model: ModelIdentity | undefined): string {
  if (!model) return "none";
  return [model.provider, model.id, model.name].filter(Boolean).join("/");
}

export function matchFlashModel(model: ModelIdentity | undefined, config: DshConfig): MatchResult {
  const identity = modelIdentity(model);
  if (config.forceModelFamily === "deepseek-v4-flash") {
    return { matched: true, forced: true, identity };
  }
  if (!model) return { matched: false, forced: false, identity };
  const candidates = [model.id, model.name, `${model.provider ?? ""}/${model.id ?? ""}`, identity]
    .filter((item): item is string => Boolean(item));
  for (const pattern of config.modelPatterns) {
    if (candidates.some((candidate) => patternMatches(pattern, candidate))) {
      return { matched: true, forced: false, identity, pattern };
    }
  }
  return { matched: false, forced: false, identity };
}

export function isEnabled(mode: DshConfig["mode"], matched: boolean): boolean {
  return mode === "on" || (mode === "auto" && matched);
}
