import Link from "next/link";
import { ArrowLeft, CheckCircle2, XCircle, MinusCircle, Terminal } from "lucide-react";
import { collectReport, getNewsStats } from "@/lib/news";
import { CollectFreshness } from "@/components/collect-freshness";
import cfg from "@/data/sources.json";

export const metadata = {
  title: "采集源状态",
  description: "自动采集的信息源清单、抓取结果与维护方式。",
};

type CfgSource = {
  id: string;
  name: string;
  url: string;
  kind: string;
  lang?: string;
  enabled?: boolean;
  tags?: string[];
  note?: string;
  maxItems?: number;
};

export default async function SourcesPage() {
  const newsStats = await getNewsStats();
  const report = collectReport.sources ?? [];
  const byId = new Map(report.map((r) => [r.id, r]));
  const rows = (cfg.sources as CfgSource[])
    .map((s) => ({ ...s, report: byId.get(s.id), active: s.enabled !== false }))
    .sort((a, b) => Number(b.active) - Number(a.active));

  const activeRows = rows.filter((r) => r.active);
  const healthy = activeRows.filter((r) => r.report?.status !== "error").length;

  return (
    <main className="mx-auto max-w-4xl px-5 pb-10 pt-10">
      <Link
        href="/news"
        className="inline-flex items-center gap-1.5 text-[12.5px] text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        资讯动态
      </Link>

      <div className="mt-6">
        <h1 className="text-[28px] font-semibold tracking-tight">采集源状态</h1>
        <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-muted">
          最近一次跑批：<CollectFreshness updatedAt={newsStats.updatedAt} />
          ，启用 {activeRows.length} 个源，{healthy} 个正常。抓取失败的源不影响其他源，
          下一次跑批会自动重试。
        </p>
      </div>

      <div className="mt-8 overflow-hidden rounded-xl border border-line bg-panel">
        <div className="grid grid-cols-[1fr_64px_64px_64px_64px] gap-2 border-b border-line px-4 py-2.5 text-[11px] uppercase tracking-widest text-dim">
          <span>信息源</span>
          <span className="text-right">抓到</span>
          <span className="text-right">新增</span>
          <span className="text-right">过滤</span>
          <span className="text-right">耗时</span>
        </div>

        {rows.map((s) => (
          <div
            key={s.id}
            className="grid grid-cols-[1fr_64px_64px_64px_64px] items-center gap-2 border-b border-line/60 px-4 py-3 last:border-0"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {!s.active ? (
                  <MinusCircle className="h-3.5 w-3.5 shrink-0 text-dim" />
                ) : s.report?.status === "error" ? (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-closed" />
                ) : (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      s.report?.status === "empty" ? "text-dim" : "text-open"
                    }`}
                  />
                )}
                <span className={`truncate text-[13px] ${s.active ? "" : "text-muted"}`}>
                  {s.name}
                </span>
                <span className="shrink-0 rounded border border-line px-1 text-[10px] text-dim">
                  {s.id}
                </span>
                {!s.active && (
                  <span className="shrink-0 rounded border border-line bg-panel-2 px-1 py-0.5 text-[10px] text-dim">
                    未启用
                  </span>
                )}
                {s.active && s.report?.status === "empty" && (
                  <span className="shrink-0 text-[10px] text-dim">无更新</span>
                )}
                {(s.tags ?? []).map((t) => (
                  <span
                    key={t}
                    className="shrink-0 rounded border border-line/70 px-1 py-0.5 text-[10px] text-dim"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-1 pl-5 text-[10.5px] leading-relaxed text-dim">
                {s.report?.error ? (
                  <span className="text-closed/80">{s.report.error}</span>
                ) : s.note ? (
                  <span className="font-sans">{s.note}</span>
                ) : (
                  <span className="block truncate font-mono">
                    {s.url.split("?")[0]}
                  </span>
                )}
              </div>
            </div>
            {s.report ? (
              <>
                <span className="text-right font-mono text-[12px]">{s.report.fetched}</span>
                <span className="text-right font-mono text-[12px]">{s.report.kept}</span>
                <span className="text-right font-mono text-[12px] text-dim">
                  {s.report.filtered}
                </span>
                <span className="text-right font-mono text-[10.5px] text-dim">
                  {s.report.ms}ms
                </span>
              </>
            ) : (
              <span className="col-span-4 text-right font-mono text-[11px] text-dim">—</span>
            )}
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11.5px] leading-relaxed text-dim">
        抓到 = 源返回的条目数；新增 = 本次新入库；过滤 = 被关键词门槛拦掉的新闻。
        同一批条目重复跑不会重复入库，所以「新增 0」通常代表已是最新状态。
        采集计划为每天两次（北京时间 08:10 / 20:10），距上次超过 14 小时变黄、18 小时标红。
      </p>

      <section className="mt-10">
        <h2 className="text-[16px] font-semibold">怎么加源 / 怎么定时跑</h2>

        <div className="mt-4 space-y-3">
          <Step
            n="1"
            title="编辑 data/sources.json"
            body="追加一条对象：id、name、url（RSS/Atom 地址）、kind、tags；requireKeywords 为 true 时先过关键词，minKeywordHits 控制门槛，enabled 控制启停。"
            code={`{
  "id": "my-blog",
  "name": "某某博客",
  "url": "https://example.com/rss.xml",
  "kind": "vendor",
  "requireKeywords": true,
  "minKeywordHits": 2,
  "enabled": true,
  "maxItems": 6,
  "tags": ["自定义"]
}`}
          />
          <Step
            n="2"
            title="先试跑，确认能抓到"
            body="--dry 只打印不写文件；--source 只跑指定源；--limit 限制每个源条数。返回 HTML 而不是 XML 会被判失败。"
            code={`npm run collect:dry
node scripts/collect.mjs --source=qbitai --limit=3`}
          />
          <Step
            n="3"
            title="正式采集并重建"
            body="采集结果写进 data/news.auto.json，构建时自动与人工条目合并，页面不用改。"
            code={`npm run collect && npm run build`}
          />
          <Step
            n="4"
            title="挂定时任务"
            body="服务器 crontab 每天两次；GitHub 托管则启用仓库里的 .github/workflows/collect.yml。"
            code={`# crontab -e  (每天 08:10 与 20:10)
10 8,20 * * * cd /path/to/model-compass && npm run collect && npm run build`}
          />
        </div>
      </section>

      <p className="mt-8 flex items-start gap-2 rounded-xl border border-line bg-panel/50 p-4 text-[11.5px] leading-relaxed text-dim">
        <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand/60" />
        只抓标题、摘要、链接与发布时间，不转载全文。国内站点普遍有反爬：机器之心、36 氪直接返回 HTML，
        需走自建 RSSHub 或带登录态；这类源保持「未启用」，避免脏数据进时间线。
      </p>
    </main>
  );
}

function Step({
  n,
  title,
  body,
  code,
}: {
  n: string;
  title: string;
  body: string;
  code: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand/15 font-mono text-[11px] text-brand">
          {n}
        </span>
        <span className="text-[13.5px] font-medium">{title}</span>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{body}</p>
      <pre className="mt-3 overflow-x-auto rounded-lg border border-line bg-ink/70 p-3 font-mono text-[11.5px] leading-relaxed text-fg/80">
        {code}
      </pre>
    </div>
  );
}
