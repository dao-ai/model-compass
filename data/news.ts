import type { NewsItem } from "@/lib/types";

/** 种子内容：用于验证时间线与列表交互，正式运营时应由后台或采集脚本填充 */
import raw from "./news.json";

/** 初始种子数据（JSON）。运行时优先读数据库，见 lib/store.ts */
export const news = raw as unknown as NewsItem[];

export const newsCategoryLabels: Record<NewsItem["category"], string> = {
  release: "发布",
  industry: "行业",
  paper: "论文",
  tool: "工具",
};
