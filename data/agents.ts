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

/** 产品形态四级口径：场景回答「干什么」，形态回答「谁在主导流程」 */
export const kindLabels: Record<AgentProduct["kind"], string> = {
  agent: "自主 Agent",
  platform: "Agent 平台 / 编排",
  framework: "开发框架 / SDK",
  tool: "AI 工具 / 助手",
};

/** 形态判定说明，详情页直接展示，方便区分工具与 Agent */
export const kindNotes: Record<AgentProduct["kind"], string> = {
  agent: "给目标即可自主规划、多步执行、调用工具并交付结果，人在关键节点验收。",
  platform: "用于搭建、编排、部署或治理 Agent 与工作流；本身不直接替你完成某一类具体业务。",
  framework: "供开发者写代码构建 Agent 的开源库、运行时或协议栈，需要二次开发。",
  tool: "单步或短链生成、编辑、问答与补全，每一步由人发起和把控，不构成自主闭环。",
};

export const kindOptions = Object.entries(kindLabels).map(
  ([value, label]) => ({ value: value as AgentProduct["kind"], label }),
);
