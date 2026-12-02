import type { NewsItem } from "@/lib/types";

/** 人工资讯字典与分类标签；数据源是 news.json，采集条目在 news.auto.json */
import raw from "./news.json";

/** 人工维护的资讯条目 */
export const news = raw as unknown as NewsItem[];

export const newsCategoryLabels: Record<NewsItem["category"], string> = {
  release: "发布",
  industry: "行业",
  paper: "论文",
  tool: "工具",
};
