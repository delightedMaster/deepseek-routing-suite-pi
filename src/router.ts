import type { Route } from "./types.js";

const BUILD_RE = /(开发|创建|写一个|写|生成|从零|做|做一个|做个|游戏|网页|网站|构建|新项目|搭建|实现|做出|上线|落地|脚本|工具|应用|build|create|develop|generate|implement|write a|write an|build a|make a|new project)/gi;
const FIX_RE = /(修复|修一下|调试|重构|维护|排查|报错|出错|崩溃|优化|审查|review|fix|debug|refactor|maintain|repair|broken|break|为什么|异常|故障|迁移|升级|兼容)/gi;
const COMPLEX_RE = /(重构|架构|全面|详细|设计|系统|优化|分析|survey|overview|architecture|refactor|comprehensive|detailed|design|system|optimize|analyze)/i;
const CHAT_RE = /^(你好|您好|hello|hi|hey|嗨|哈喽|在吗|谢谢|感谢|thanks|thank you|早上好|下午好|晚上好|嗯|好|ok|okay|yes|no|嗯嗯|好的)[!。.!？?~～]*$/i;

function count(regex: RegExp, text: string): number {
  return [...text.matchAll(regex)].length;
}

export function classifyTask(text: string): Route {
  const build = count(BUILD_RE, text);
  const fix = count(FIX_RE, text);
  if (build > fix) return "react";
  if (fix > build) return "spec";
  return "weak";
}

export function isComplexTask(text: string): boolean {
  return text.length > 120 || COMPLEX_RE.test(text);
}

export function isChatTask(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || CHAT_RE.test(trimmed)) return true;
  if (trimmed.length > 24) return false;
  return count(BUILD_RE, trimmed) === 0 && count(FIX_RE, trimmed) === 0;
}
