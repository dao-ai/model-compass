export type ModelType =
  | "llm"
  | "multimodal"
  | "image"
  | "video"
  | "audio"
  | "code"
  | "embedding";

export interface Model {
  slug: string;
  name: string;
  vendor: string;
  type: ModelType;
  openness: "open" | "closed";
  /** 上下文窗口，单位 token；不适用时为 null */
  context: number | null;
  /** 输入价格，按厂商定价单位原样记录，如 "$0.01 / 1K tok" */
  priceIn: string | null;
  priceOut: string | null;
  releaseDate: string;
  updated: string;
  tags: string[];
  summary: string;
  strengths: string[];
  url: string;
}

export type AgentCategory =
  | "chat"
  | "coding"
  | "writing"
  | "image"
  | "video"
  | "audio"
  | "automation"
  | "research"
  | "office";

export type Pricing = "free" | "freemium" | "paid" | "api";

export interface AgentProduct {
  slug: string;
  name: string;
  vendor: string;
  category: AgentCategory;
  pricing: Pricing;
  summary: string;
  features: string[];
  platforms: string[];
  releaseDate: string;
  tags: string[];
  url: string;
}

export type NewsCategory = "release" | "industry" | "paper" | "tool";

export interface NewsItem {
  id: string;
  date: string;
  title: string;
  category: NewsCategory;
  source: string;
  summary: string;
  tags: string[];
  link?: string;
  /** 来源 RSS 源 id（自动采集条目） */
  sourceId?: string;
  /** true = 采集脚本自动抓取，false/undefined = 人工维护 */
  auto?: boolean;
  /** 中文译稿（英文来源条目由 data/news.zh.json 提供） */
  titleZh?: string;
  summaryZh?: string;
}

export type SourceStatus = "ok" | "empty" | "error";

export interface SourceReport {
  id: string;
  name: string;
  url: string;
  status: SourceStatus;
  fetched: number;
  kept: number;
  filtered: number;
  ms: number;
  error?: string;
}

export interface CollectReport {
  updatedAt: string;
  sources: SourceReport[];
}

export interface Resource {
  id: string;
  title: string;
  type: "教程" | "文档" | "课程" | "Prompt" | "社区";
  level: "入门" | "进阶" | "实战";
  summary: string;
  url: string;
  tags: string[];
}
