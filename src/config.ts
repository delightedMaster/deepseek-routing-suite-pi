import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DshConfig } from "./types.js";

export const DEFAULT_CONFIG: DshConfig = {
  mode: "auto",
  strategy: "flash-routing",
  modelPatterns: [
    "deepseek-v4-flash",
    "deepseek-v4.1-flash",
    "deepseek-flash",
    "deepseek/v4-flash",
  ],
  debug: false,
  experimental: {
    providerPayloadRewrite: false,
    dynamicToolExposure: false,
    aggressiveReinforcement: false,
  },
};

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function parseConfig(value: unknown): DshConfig {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("configuration must be a JSON object");
  }
  const input = value as Record<string, unknown>;
  const mode = input.mode ?? DEFAULT_CONFIG.mode;
  if (mode !== "auto" && mode !== "on" && mode !== "off") {
    throw new Error("mode must be auto, on, or off");
  }
  const strategy = input.strategy ?? DEFAULT_CONFIG.strategy;
  if (strategy !== "flash-routing") {
    throw new Error("only strategy flash-routing is supported");
  }
  let modelPatterns = DEFAULT_CONFIG.modelPatterns;
  if (input.modelPatterns !== undefined) {
    if (!Array.isArray(input.modelPatterns) || !input.modelPatterns.every((item) => typeof item === "string" && item.length > 0)) {
      throw new Error("modelPatterns must be an array of non-empty strings");
    }
    modelPatterns = [...input.modelPatterns];
  }
  const forceModelFamily = input.forceModelFamily;
  if (forceModelFamily !== undefined && forceModelFamily !== "deepseek-v4-flash") {
    throw new Error("forceModelFamily must be deepseek-v4-flash when set");
  }
  const experimentalInput = input.experimental;
  if (experimentalInput !== undefined && (!experimentalInput || typeof experimentalInput !== "object" || Array.isArray(experimentalInput))) {
    throw new Error("experimental must be an object");
  }
  const experimental = experimentalInput as Record<string, unknown> | undefined;
  const flag = (name: keyof DshConfig["experimental"]): boolean => {
    const candidate = experimental?.[name];
    if (candidate === undefined) return DEFAULT_CONFIG.experimental[name];
    if (!isBoolean(candidate)) throw new Error(`experimental.${name} must be boolean`);
    return candidate;
  };
  if (input.debug !== undefined && !isBoolean(input.debug)) throw new Error("debug must be boolean");
  return {
    mode,
    strategy,
    modelPatterns,
    forceModelFamily,
    debug: (input.debug as boolean | undefined) ?? DEFAULT_CONFIG.debug,
    experimental: {
      providerPayloadRewrite: flag("providerPayloadRewrite"),
      dynamicToolExposure: flag("dynamicToolExposure"),
      aggressiveReinforcement: flag("aggressiveReinforcement"),
    },
  };
}

export async function loadProjectConfig(cwd: string, trusted: boolean): Promise<{ config: DshConfig; warning?: string }> {
  if (!trusted) return { config: structuredClone(DEFAULT_CONFIG) };
  const path = join(cwd, ".pi", "dsh-routing.json");
  try {
    const text = await readFile(path, "utf8");
    return { config: parseConfig(JSON.parse(text)) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { config: structuredClone(DEFAULT_CONFIG) };
    return { config: structuredClone(DEFAULT_CONFIG), warning: `ignored invalid ${path}: ${(error as Error).message}` };
  }
}
