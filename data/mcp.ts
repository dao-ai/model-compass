import type { McpAuth, McpCategory, McpServer } from "@/lib/types";
import raw from "./mcp-servers.json";

/** 整批 MCP 服务资料核对月份（对应官方 Registry 2026-12 的查询结果） */
export const mcpVerifiedAt = "2026-12";

/** 唯一真源：data/mcp-servers.json；读取口径见 lib/store.ts */
export const mcpServers = raw as unknown as McpServer[];

export const mcpCategoryLabels: Record<McpCategory, string> = {
  dev: "编程开发",
  docs: "文档与笔记",
  search: "联网搜索 / 抓取",
  browser: "浏览器自动化",
  data: "数据库与后端",
  design: "设计",
  office: "办公协作",
  cloud: "云服务与部署",
  media: "音视频与 AI 能力",
  biz: "支付与财务",
  utility: "基础工具",
};

export const mcpAuthLabels: Record<McpAuth, string> = {
  none: "免 Key，开箱即用",
  optional: "Key 可选（不填也能用）",
  "api-key": "需要 API Key",
  oauth: "网页授权（OAuth）",
};

export const mcpAccessLabels: Record<McpServer["access"], string> = {
  "read-only": "只读",
  "read-write": "可读写",
};

export const mcpCategoryOptions = Object.entries(mcpCategoryLabels).map(
  ([value, label]) => ({ value: value as McpCategory, label }),
);