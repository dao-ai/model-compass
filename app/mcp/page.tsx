import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, Copy, Plug, RotateCw } from "lucide-react";
import { getMcpServers } from "@/lib/store";
import { mcpVerifiedAt } from "@/data/mcp";
import { McpCard } from "@/components/mcp-card";
import { McpExplorer } from "@/components/mcp-explorer";
import { ExplorerSkeleton } from "@/components/content-skeleton";

export const metadata = {
  title: "MCP 服务",
  description:
    "给 AI 接上工具和数据：精选常用 MCP 服务，中文说明能干什么、怎么连，复制一段配置到 Cursor / Claude Desktop / Cline / VS Code 就能用。",
};

const steps = [
  {
    icon: Plug,
    title: "1 · 有个支持 MCP 的客户端",
    desc: "Cursor、Claude Desktop、Cline 或 VS Code 都行，任选一个你已经在用的。",
  },
  {
    icon: Copy,
    title: "2 · 复制配置到对应文件",
    desc: "在下面每个服务的详情页里选你的客户端，点「复制」把 JSON 粘到配置文件。",
  },
  {
    icon: RotateCw,
    title: "3 · 重启客户端，开聊",
    desc: "重启后直接跟 AI 说「用刚才那个工具帮我……」，它会自己调用。",
  },
];

export default async function McpPage() {
  const servers = await getMcpServers();
  const starters = servers.filter((s) => s.starter);
  const remoteCount = servers.filter((s) => s.remote).length;

  return (
    <main className="pb-10">
      <section className="relative overflow-hidden">
        <div className="glow pointer-events-none absolute inset-x-0 top-0 h-[320px]" />
        <div className="relative page-shell pt-14 md:pt-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1 text-label text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            MCP 服务 · 已收录 {servers.length} 个（{remoteCount} 个远程可直连）
          </div>
          <h1 className="mt-5 max-w-3xl text-display font-semibold leading-[1.15] tracking-tight">
            MCP 服务，
            <span className="bg-gradient-to-r from-brand to-brand-2 bg-clip-text text-transparent">
              照着装就能用
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-body leading-relaxed text-muted">
            MCP 是让 AI 接上外部工具和数据的标准接口。这里挑好了常用的服务，
            写清它<strong className="font-medium text-fg/90">能帮你干什么</strong>、
            <strong className="font-medium text-fg/90">怎么连</strong>——
            复制一段配置粘贴进去，重启客户端就行，不用懂原理。
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-note">
            <Link
              href="/mcp/guide"
              className="inline-flex items-center gap-1.5 text-brand hover:text-brand/80"
            >
              <BookOpen className="h-4 w-4" /> 第一次装？看 3 分钟上手指南
            </Link>
            <a href="#servers" className="text-muted hover:text-fg">
              直接看全部服务 ↓
            </a>
          </div>
        </div>
      </section>

      {/* 三步上手 */}
      <section className="page-shell mt-10">
        <div className="grid gap-3 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.title} className="rounded-xl border border-line bg-panel p-4">
              <s.icon className="h-4 w-4 text-brand" />
              <div className="mt-2.5 text-body font-medium">{s.title}</div>
              <p className="mt-1 text-note leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 新手首选 */}
      {starters.length > 0 && (
        <section className="page-shell mt-12">
          <div className="mb-4">
            <h2 className="text-section font-semibold tracking-tight">新手先装这几个</h2>
            <p className="mt-1 text-note text-muted">
              免 Key 或网页授权就行、安装最简单，先装上体验一下 MCP 是什么感觉
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {starters.map((s) => (
              <McpCard key={s.slug} server={s} />
            ))}
          </div>
        </section>
      )}

      {/* 全部服务 */}
      <section className="page-shell mt-14">
        <div className="mb-5">
          <h2 className="text-section font-semibold tracking-tight">全部 MCP 服务</h2>
          <p className="mt-1 text-note text-muted">
            按用途筛选，或直接搜「搜索 / 文档 / 浏览器 / 数据库」这类词
          </p>
        </div>
        <Suspense
          fallback={<ExplorerSkeleton />}
        >
          <McpExplorer servers={servers} />
        </Suspense>

        <p className="mt-8 text-caption leading-relaxed text-dim">
          资料核对 {mcpVerifiedAt}（来自官方 MCP Registry 元数据 + 各项目公开资料），版本号可能已更新，以服务方为准。
          收录不代表推荐；带「可读写」标记的服务接入后会改动你的数据，请先看详情页的安全提示。
        </p>
      </section>
    </main>
  );
}