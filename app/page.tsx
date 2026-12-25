import Link from "next/link";
import {
  ArrowRight,
  Search,
  Layers,
  Bot,
  Plug,
  Puzzle,
  Newspaper,
  LineChart,
  Cpu,
} from "lucide-react";
import { agentsVerifiedAt, kindLabels, kindOptions } from "@/data/agents";
import { hardwareVerifiedAt } from "@/data/hardware";
import { getBalancedNews, getNewsStats, newsCategoryLabels } from "@/lib/news";
import { getAgents, getHardware, getModels } from "@/lib/store";
import type { AgentProduct, Hardware, Model } from "@/lib/types";
import { ModelCard } from "@/components/model-card";
import { AgentCard } from "@/components/agent-card";
import { HardwareCard } from "@/components/hardware-card";
import { ModelTimelineChart } from "@/components/model-timeline-chart";
import { isPlannedNode, nodeMonth } from "@/lib/format";

const entries = [
  { href: "/models?type=llm", icon: Layers, title: "语言模型", desc: "对话、推理、代码" },
  { href: "/models?type=multimodal", icon: Layers, title: "多模态", desc: "图文音视频统一" },
  { href: "/models?type=image", icon: Layers, title: "图像生成", desc: "文生图 / 编辑" },
  { href: "/models?type=video", icon: Layers, title: "视频生成", desc: "短片与多镜头" },
  { href: "/agents", icon: Bot, title: "Agent 产品", desc: "四级形态 / 场景筛选" },
  { href: "/hardware", icon: Cpu, title: "智能硬件", desc: "机器人 / 无人机 / 3D 打印" },
  { href: "/mcp", icon: Plug, title: "MCP 服务", desc: "照着装就能用" },
  { href: "/skills", icon: Puzzle, title: "热门 Skills", desc: "给 AI 装做事流程" },
  { href: "/news", icon: Newspaper, title: "资讯动态", desc: "发布与行业变化" },
];

// 模型侧没有使用量 / 热度数据，按全部能力类型各取一个「最近更新」的代表
// （含新增的 robotics 具身方向）；最新鲜的条目优先，同月按发布日期排。
// Agent 侧按四级形态（agent / platform / framework / tool）各取一个近期代表，
// 尽量错开场景，让「工具 vs Agent」的边界在首页就能看出来。
const FEATURED_MODEL_TYPES = [
  "llm",
  "multimodal",
  "code",
  "image",
  "video",
  "3d",
  "audio",
  "robotics",
  "embedding",
] as const;
const FEATURED_AGENT_KINDS = ["agent", "platform", "framework", "tool"] as const;
// 硬件按「最容易被问到」的四类各取一个最新节点代表：人形、机器狗、无人车、脑机接口
const FEATURED_HARDWARE_CATEGORIES: Hardware["category"][] = [
  "humanoid",
  "quadruped",
  "robotaxi",
  "bci",
];
const byModelFreshness = (a: Model, b: Model) =>
  String(b.updated).localeCompare(String(a.updated)) ||
  String(b.releaseDate).localeCompare(String(a.releaseDate));
const byAgentFreshness = (a: AgentProduct, b: AgentProduct) =>
  String(b.releaseDate).localeCompare(String(a.releaseDate));
const byHardwareFreshness = (a: Hardware, b: Hardware) => {
  const pa = isPlannedNode(a.releaseDate, hardwareVerifiedAt);
  const pb = isPlannedNode(b.releaseDate, hardwareVerifiedAt);
  if (pa !== pb) return pa ? 1 : -1;
  return (
    nodeMonth(b.releaseDate).localeCompare(nodeMonth(a.releaseDate)) ||
    a.name.localeCompare(b.name, "zh-CN")
  );
};

export default async function HomePage() {
  const models = await getModels();
  const agents = await getAgents();
  const hardware = await getHardware();
  const newsStats = await getNewsStats();
  const featured = FEATURED_MODEL_TYPES.flatMap((type) => {
    const hit = models.filter((m) => m.type === type).sort(byModelFreshness)[0];
    return hit ? [hit] : [];
  });
  const usedCategories = new Set<AgentProduct["category"]>();
  const featuredAgents = FEATURED_AGENT_KINDS.flatMap((kind) => {
    const candidates = agents.filter((a) => a.kind === kind).sort(byAgentFreshness);
    // 只在同档发布日期内错开场景，避免为去重挑到几年前的旧条目
    const newest = candidates[0]?.releaseDate;
    const hit =
      candidates.find(
        (a) => a.releaseDate === newest && !usedCategories.has(a.category),
      ) ?? candidates[0];
    if (hit) usedCategories.add(hit.category);
    return hit ? [hit] : [];
  });
  const featuredHardware = FEATURED_HARDWARE_CATEGORIES.flatMap((category) => {
    const hit = hardware
      .filter((h) => h.category === category)
      .sort(byHardwareFreshness)[0];
    return hit ? [hit] : [];
  });
  const latestNews = (await getBalancedNews()).slice(0, 4);

  const vendorCounts = new Map<string, number>();
  models.forEach((m) => vendorCounts.set(m.vendor, (vendorCounts.get(m.vendor) ?? 0) + 1));
  const topVendors = [...vendorCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
    .slice(0, 6);
  const kindCounts = new Map(
    kindOptions.map((o) => [o.value, agents.filter((a) => a.kind === o.value).length]),
  );

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="glow pointer-events-none absolute inset-x-0 top-0 h-[420px]" />
        <div className="relative page-shell pb-14 pt-16 md:pt-24">
          <div className="fade-up inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1 text-label text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            已收录 {models.length} 个模型 · {agents.length} 个 Agent 产品 ·{" "}
            {hardware.length} 款智能硬件 · {vendorCounts.size} 个厂商
          </div>

          <h1 className="fade-up mt-6 max-w-4xl text-balance text-display font-semibold leading-[1.15] tracking-tight md:text-hero">
            把模型、Agent 和 AI 动态
            <br />
            <span className="bg-gradient-to-r from-brand to-brand-2 bg-clip-text text-transparent">
              收进一个地方
            </span>
          </h1>

          <p className="fade-up mt-5 max-w-2xl text-body leading-relaxed text-muted">
            按能力、厂商、开源状态查模型，按场景与形态找 Agent 工具，按时间线跟行业变化。
            不做资讯搬运，只做能查、能比、能用的结构化资料。
          </p>

          {/* 搜索 */}
          <form action="/models" className="fade-up mt-8 flex max-w-2xl gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
              <input
                name="q"
                placeholder="搜模型名、厂商或标签，例如 Claude / 视频 / 开源"
                className="h-12 w-full rounded-xl border border-line bg-panel pl-10 pr-4 text-body text-fg outline-none transition placeholder:text-dim focus:border-brand/50 focus:bg-panel-2"
              />
            </div>
            <button
              type="submit"
              className="h-12 shrink-0 rounded-xl bg-brand px-5 text-body font-medium text-ink transition hover:bg-brand/85"
            >
              搜索
            </button>
          </form>

          {/* 按厂商快捷浏览，直达 /models?vendor=… */}
          <div className="fade-up mt-3 flex flex-wrap items-center gap-2 text-label text-dim">
            <span>按厂商：</span>
            {topVendors.map(([v, n]) => (
              <Link
                key={v}
                href={`/models?vendor=${encodeURIComponent(v)}`}
                className="rounded-full border border-line bg-panel/60 px-2.5 py-1 text-muted transition hover:border-brand/35 hover:text-fg"
              >
                {v} <span className="font-mono text-dim">({n})</span>
              </Link>
            ))}
          </div>

          {/* 按四级形态快捷浏览，直达 /agents?kind=… */}
          <div className="fade-up mt-2 flex flex-wrap items-center gap-2 text-label text-dim">
            <span>按形态：</span>
            {kindOptions.map((o) => (
              <Link
                key={o.value}
                href={`/agents?kind=${o.value}`}
                className="rounded-full border border-line bg-panel/60 px-2.5 py-1 text-muted transition hover:border-brand/35 hover:text-fg"
              >
                {kindLabels[o.value]}{" "}
                <span className="font-mono text-dim">({kindCounts.get(o.value) ?? 0})</span>
              </Link>
            ))}
          </div>

          {/* 分类入口 */}
          <div className="fade-up mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {entries.map((e) => (
              <Link
                key={e.title}
                href={e.href}
                className="group rounded-xl border border-line bg-panel/60 p-3.5 transition hover:border-brand/35 hover:bg-panel-2"
              >
                <e.icon className="h-4 w-4 text-brand/80" />
                <div className="mt-2.5 text-note font-medium">{e.title}</div>
                <div className="mt-0.5 text-label text-dim">{e.desc}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 新增模型时间曲线 */}
      <section className="page-shell mt-14">
        <SectionHead
          title="新增模型时间曲线"
          desc="按发布月份统计收录模型数量：中国、美国两条线，虚线为全部（含其他地区厂商）"
          href="/models"
          linkText="全部模型"
        />
        <div className="rounded-2xl border border-line bg-panel/60 p-4 md:p-6">
          <ModelTimelineChart models={models} />
        </div>
      </section>

      {/* 模型 */}
      <section className="page-shell mt-16">
        <SectionHead
          title="模型速览"
          desc="按全部能力类型各选一个最近更新的代表（含具身方向），完整列表可筛选对比"
          href="/models"
          linkText="全部模型"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((m) => (
            <ModelCard key={m.slug} model={m} />
          ))}
        </div>
      </section>

      {/* Agent */}
      <section className="page-shell mt-16">
        <SectionHead
          title="Agent 与工具"
          desc="按自主 Agent / 平台 / 框架 / 工具四级形态各取一个近期代表"
          href="/agents"
          linkText="全部 Agent"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {featuredAgents.map((a) => (
            <AgentCard key={a.slug} agent={a} />
          ))}
        </div>
      </section>

      {/* 智能硬件 */}
      <section className="page-shell mt-16">
        <SectionHead
          title="智能硬件"
          desc="人形机器人、机器狗、无人驾驶、脑机接口各取一个最新节点代表；另有 AI 眼镜、无人机、外骨骼与 3D 打印"
          href="/hardware"
          linkText="全部硬件"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {featuredHardware.map((h) => (
            <HardwareCard key={h.slug} item={h} />
          ))}
        </div>
      </section>

      {/* 对比入口 */}
      <section className="page-shell mt-16">
        <Link
          href="/compare"
          className="group relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-panel-2 to-panel p-7 transition hover:border-brand/35 md:flex-row md:items-center"
        >
          <div>
            <div className="flex items-center gap-1.5 text-label text-brand">
              <LineChart className="h-3.5 w-3.5" />
              横向对比
            </div>
            <h3 className="mt-2 text-title font-semibold tracking-tight">
              一次比清 4 个模型的上下文、价格与定位
            </h3>
            <p className="mt-2 max-w-lg text-note leading-relaxed text-muted">
              勾选候选模型，按统一维度并排查看，避免被单点营销参数误导。
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-line bg-ink/40 px-4 py-2.5 text-note transition group-hover:border-brand/40 group-hover:text-brand">
            开始对比 <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </section>

      {/* 资讯 */}
      <section className="page-shell mt-16">
        <SectionHead
          title="最新动态"
          desc={`自动采集 ${newsStats.totalSources} 个源 · 上次跑批 ${newsStats.lastRun}`}
          href="/news"
          linkText="全部资讯"
        />
        <div className="divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-panel/60">
          {latestNews.map((n) => (
            <Link
              key={n.id}
              href={`/news?id=${encodeURIComponent(n.id)}`}
              className="group flex flex-col gap-2 px-5 py-4 transition hover:bg-panel-2 md:flex-row md:items-center md:gap-6"
            >
              <span className="w-24 shrink-0 font-mono text-label text-dim">
                {n.date}
              </span>
              <span className="shrink-0 rounded-md border border-line px-1.5 py-0.5 text-caption text-muted">
                {newsCategoryLabels[n.category]}
              </span>
              <span className="text-note text-fg/90 transition group-hover:text-fg">
                {n.title}
              </span>
              <span className="ml-auto hidden text-caption text-dim lg:block">
                {n.source}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 数据说明 */}
      <section id="data-note" className="page-shell mt-16">
        <div className="rounded-xl border border-line/70 bg-panel/40 p-5 text-note leading-relaxed text-muted">
          <span className="font-medium text-fg">数据说明：</span>
          {`模型参数与价格按厂商公开资料人工整理，统一折算为每百万 tokens；Agent 产品资料核对至 ${agentsVerifiedAt}；智能硬件价格与产能多为厂商口径，核对至 ${hardwareVerifiedAt}；资讯由 ${newsStats.totalSources} 个源每天定时采集，`}
          <Link
            href="/sources"
            className="text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand/80"
          >
            采集源状态
          </Link>
          {`页可查最近跑批与各源健康度。数据可能滞后于厂商调整，商用前请以厂商官网为准。`}
        </div>
      </section>
    </main>
  );
}

function SectionHead({
  title,
  desc,
  href,
  linkText,
}: {
  title: string;
  desc: string;
  href: string;
  linkText: string;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-section font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-note text-muted">{desc}</p>
      </div>
      <Link
        href={href}
        className="group inline-flex shrink-0 items-center gap-1 text-note text-muted transition hover:text-brand"
      >
        {linkText}
        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
