export type ActivationMode = "auto" | "on" | "off";
export type Route = "spec" | "weak" | "mixed" | "react";

export interface ExperimentalConfig {
  providerPayloadRewrite: boolean;
  dynamicToolExposure: boolean;
  aggressiveReinforcement: boolean;
}

export interface DshConfig {
  mode: ActivationMode;
  strategy: "flash-routing";
  modelPatterns: string[];
  forceModelFamily?: "deepseek-v4-flash";
  debug: boolean;
  experimental: ExperimentalConfig;
}

export interface ModelIdentity {
  provider?: string;
  id?: string;
  name?: string;
}

export interface MatchResult {
  matched: boolean;
  forced: boolean;
  identity: string;
  pattern?: string;
}

export interface InjectionRecord {
  kind: "persona" | "guide" | "tool-filter" | "tool-promotion" | "disabled";
  summary: string;
}

export interface SessionState {
  version: 1;
  mode: ActivationMode;
  debug: boolean;
  route?: Route;
  persona?: Route;
  classified: boolean;
  chatStanddown: boolean;
  userRounds: number;
  injectionCount: number;
  reinforcementCount: number;
  toolPromoted: boolean;
  originalTools?: string[];
  lastModel?: string;
  lastMatched: boolean;
  lastRecords: InjectionRecord[];
}
