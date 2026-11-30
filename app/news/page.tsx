import { Suspense } from "react";
import { getAllNews, getNewsStats } from "@/lib/news";
import { NewsView } from "@/components/news-view";

export const metadata = {
  title: "资讯动态",
  description:
    "AI 模型发布、行业变化与论文进展的时间线，自动抓取多个信息源并与人工点评合并。",
};

export default async function NewsPage() {
  const items = await getAllNews();
  const s = await getNewsStats();

  return (
    <main className="mx-auto max-w-3xl px-5 pb-10 pt-14">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight md:text-[34px]">资讯动态</h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          只记会影响决策的事：模型能力变化、价格调整、平台规则与值得读的评测。
          自动从 {s.totalSources} 个信息源抓取，人工再做补充。
        </p>
      </div>

      <Suspense
        fallback={<div className="mt-6 h-40 animate-pulse rounded-xl border border-line bg-panel" />}
      >
        <NewsView
          items={items}
          stats={{
            total: s.total,
            manual: s.manual,
            auto: s.auto,
            okSources: s.okSources,
            totalSources: s.totalSources,
          }}
        />
      </Suspense>
    </main>
  );
}
