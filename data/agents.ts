import type { AgentProduct } from "@/lib/types";

/** 种子数据：产品形态的 Agent / AI 工具，非底层模型 */
import raw from "./agents.json";

/**
 * 这批 Agent 资料的统一核对月份。
 * Agent 是在线产品、没有「发布版本」概念，用整批核对月份表达时效，
 * 供列表页、详情页与 sitemap 的 lastModified 共用。
 */
export const agentsVerifiedAt = "2026-12";

/** 初始种子数据（JSON，唯一真源）；读取口径见 lib/store.ts */
export const agents = raw as unknown as AgentProduct[];

export const categoryLabels: Record<AgentProduct["category"], string> = {
  chat: "对话助手",
  coding: "编程开发",
  writing: "写作创作",
  image: "图像创作",
  video: "视频创作",
  audio: "语音音频",
  automation: "自动化 / 工作流",
  research: "研究检索",
  office: "办公协同",
};

export const pricingLabels: Record<AgentProduct["pricing"], string> = {
  free: "免费",
  freemium: "免费 + 订阅",
  paid: "订阅制",
  api: "按量 / API",
};

export const agentCategoryOptions = Object.entries(categoryLabels).map(
  ([value, label]) => ({ value: value as AgentProduct["category"], label }),
);
