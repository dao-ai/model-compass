import autoData from "@/data/news.auto.json";
import zhData from "@/data/news.zh.json";
import report from "@/data/collect-report.json";
import { newsCategoryLabels } from "@/data/news";
import type { CollectReport, NewsItem, SourceReport } from "@/lib/types";
import { balanceItems } from "@/lib/balance";
import { getManualNews } from "@/lib/store";

const zhDict = (zhData.items ?? {}) as Record<
  string,
  { titleZh?: string; summaryZh?: string }
>;

/** 给英文来源条目挂上中文译稿（按 id 匹配，未收录则保留原文） */
function withZh(items: NewsItem[]): NewsItem[] {
  return items.map((n) => {
    const zh = zhDict[n.id];
    return zh ? { ...n, titleZh: zh.titleZh, summaryZh: zh.summaryZh } : n;
  });
}

/** 人工维护（读库）+ 自动采集（读采集产物），按日期倒序合并 */
export async function getAllNews(): Promise<NewsItem[]> {
  const manual = await getManualNews();
  return withZh(
    [...manual, ...(autoData.items as NewsItem[])].sort((a, b) =>
      b.date.localeCompare(a.date),
    ),
  );
}

/** 均衡版：同一来源不连续占位，同一分类连续不超过 2 条，作为默认时间线 */
export async function getBalancedNews(): Promise<NewsItem[]> {
  return balanceItems(await getAllNews(), { window: 6 });
}

export async function getNewsStats() {
  const all = await getAllNews();
  const manualCount = all.filter((n) => !n.auto).length;
  return {
    total: all.length,
    manual: manualCount,
    auto: all.length - manualCount,
    updatedAt: report.updatedAt as string,
    lastRun: report.updatedAt ? report.updatedAt.slice(0, 16).replace("T", " ") : "未运行",
    sources: report.sources as SourceReport[],
    okSources: (report.sources as SourceReport[]).filter((s) => s.status !== "error").length,
    totalSources: (report.sources as SourceReport[]).length,
  };
}

export const collectReport: CollectReport = report as CollectReport;

export { newsCategoryLabels };
