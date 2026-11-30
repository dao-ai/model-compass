import type { AgentProduct } from "@/lib/types";

/** 种子数据：产品形态的 Agent / AI 工具，非底层模型 */
import raw from "./agents.json";

/** 初始种子数据（JSON）。运行时优先读数据库，见 lib/store.ts */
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
