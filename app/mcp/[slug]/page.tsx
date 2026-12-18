import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Globe, ShieldAlert, Terminal } from "lucide-react";
import { getMcpServer, getMcpServers, getMcpVerifyReport } from "@/lib/store";
import {
  mcpAccessLabels,
  mcpAuthLabels,
  mcpCategoryLabels,
  mcpVerifiedAt,
} from "@/data/mcp";
import { installMode, stdioRuntime } from "@/lib/mcp";
import { McpCard } from "@/components/mcp-card";
import { McpInstall } from "@/components/mcp-install";
import { Tag } from "@/components/model-card";

export async function generateStaticParams() {
  return (await getMcpServers()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const server = await getMcpServer(slug);
  if (!server) return { title: "MCP 服务不存在" };
  return {
    title: `${server.name} MCP 服务 · 怎么装`,
    description: `${mcpCategoryLabels[server.category]}：${server.summary}`,
  };
}

export default async function McpDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const server = await getMcpServer(slug);
  if (!server) notFound();

  const servers = await getMcpServers();
  const verify = (await getMcpVerifyReport()).results[server.slug];
  const related = servers
    .filter((s) => s.slug !== server.slug && s.category === server.category)
    .slice(0, 3);

  const remote = installMode(server) === "remote";
  const runtime = stdioRuntime(server);

  return (
    <main className="page-shell pb-10 pt-10">
      <Link
        href="/mcp"
        className="inline-flex items-center gap-1.5 text-note text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        MCP 服务
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-display font-semibold tracking-tight">{server.name}</h1>
            {server.official && (
              <span className="rounded-full border border-open/30 bg-open/10 px-2 py-0.5 text-caption text-open">
                官方
              </span>
            )}
            {server.starter && (
              <span className="rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-caption text-brand">
                新手首选
              </span>
            )}
          </div>
          <p className="mt-1.5 text-note text-muted">
            {server.publisher} · {mcpCategoryLabels[server.category]} · v{server.version}
          </p>

          <p className="mt-6 max-w-2xl text-body leading-[1.8] text-fg/85">
            {server.summary}
          </p>

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">它能帮你做什么</h2>
            <ul className="mt-3 space-y-2">
              {server.useCases.map((u) => (
                <li key={u} className="flex items-start gap-2.5 text-note text-fg/85">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {u}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-9">
            <h2 className="text-section font-semibold tracking-tight">怎么装</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-note text-muted">
              {remote ? (
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-brand" />
                  远程服务：不用装任何东西，客户端填上地址就能连
                  {server.auth === "oauth" ? "，首次连接会弹网页让你登录授权" : ""}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Terminal className="h-4 w-4" />
                  本地运行：{runtime ? runtime.hint : "需要本机有对应运行时"}
                </span>
              )}
            </div>
            <ol className="mt-3 space-y-1.5 text-note text-fg/85">
              {remote ? (
                <>
                  <li>1. 选你用的客户端，点「复制」。</li>
                  <li>2. 粘贴到下面写的配置文件 / 面板里并保存。</li>
                  <li>3. 重启客户端；第一次用到时会弹授权页面，按提示登录即可。</li>
                </>
              ) : (
                <>
                  <li>1. 确认本机已装 {runtime?.runtime ?? "运行时"}。</li>
                  <li>2. 选你用的客户端，点「复制」。</li>
                  <li>3. 粘贴到配置文件里并保存，重启客户端。</li>
                </>
              )}
            </ol>

            <div className="mt-4">
              <McpInstall server={server} />
            </div>

            {server.setupNote && (
              <p className="mt-3 rounded-lg border border-line/70 bg-panel/50 px-4 py-3 text-note leading-relaxed text-muted">
                <span className="font-medium text-fg/90">注意：</span>
                {server.setupNote}
              </p>
            )}

            <p className="mt-3 text-label leading-relaxed text-dim">
              配置里的尖括号占位（如 <span className="font-mono">&lt;你的 Key&gt;</span>）要换成你自己的真实值，
              别把 Key 原样粘进去。报错排查见{" "}
              <Link href="/mcp/guide" className="text-brand hover:text-brand/80">
                上手指南
              </Link>
              。
            </p>
          </div>

          {server.access === "read-write" && (
            <div className="mt-8 flex items-start gap-3 rounded-xl border border-legacy/30 bg-legacy/5 p-4">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-legacy" />
              <p className="text-note leading-relaxed text-fg/85">
                <span className="font-medium text-legacy">接入后 AI 可能改动你的数据。</span>
                这个服务不是纯只读的（比如能建任务、改表、发内容）。建议先用只读账号或测试项目试，
                确认没问题再接正式数据。
              </p>
            </div>
          )}

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">标签</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {server.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="text-label uppercase tracking-widest text-dim">基本信息</div>
            <dl className="mt-3 divide-y divide-line/70">
              {[
                { label: "发布方", value: server.publisher },
                { label: "用途", value: mcpCategoryLabels[server.category] },
                { label: "连接方式", value: remote ? "远程地址（免安装）" : "本地运行" },
                { label: "鉴权", value: mcpAuthLabels[server.auth] },
                { label: "权限", value: mcpAccessLabels[server.access] },
                { label: "版本", value: `v${server.version}` },
                ...(typeof server.stars === "number"
                  ? [{ label: "仓库 Stars", value: server.stars.toLocaleString("en-US") }]
                  : []),
                ...(server.repoPushedAt
                  ? [{ label: "仓库最近提交", value: server.repoPushedAt }]
                  : []),
                { label: "上架名", value: server.registryName ?? "未上架官方 Registry" },
                { label: "资料核对", value: mcpVerifiedAt },
              ].map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-label text-dim">{row.label}</dt>
                  <dd className="text-right text-note text-fg/90">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {server.archived && (
            <div className="rounded-xl border border-retired/30 bg-retired/5 p-4 text-note leading-relaxed text-fg/85">
              <span className="font-medium text-retired">仓库已归档：</span>
              作者已停止维护，建议换用同类服务里的其他选项。
            </div>
          )}

          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="text-label uppercase tracking-widest text-dim">自动实测</div>
            {verify ? (
              <>
                <div className="mt-2.5 flex items-center gap-2 text-note">
                  <span
                    className={
                      verify.result === "ok"
                        ? "h-1.5 w-1.5 rounded-full bg-open"
                        : verify.result === "fail"
                          ? "h-1.5 w-1.5 rounded-full bg-retired"
                          : "h-1.5 w-1.5 rounded-full bg-dim"
                    }
                  />
                  <span
                    className={
                      verify.result === "ok"
                        ? "text-open"
                        : verify.result === "fail"
                          ? "text-retired"
                          : "text-muted"
                    }
                  >
                    {verify.result === "ok"
                      ? "通过"
                      : verify.result === "fail"
                        ? "未通过"
                        : "未实测"}
                  </span>
                </div>
                <p className="mt-1.5 text-label leading-relaxed text-muted">{verify.detail}</p>
                <p className="mt-1.5 text-caption text-dim">
                  实测日期 {verify.date} · 脚本自动探测一次的结果，不代表功能全部可用
                </p>
              </>
            ) : (
              <p className="mt-2 text-label text-muted">还没有实测记录</p>
            )}
          </div>

          <a
            href={server.website}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-note font-medium text-ink transition hover:bg-brand/85"
          >
            访问官网 / 文档 <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {server.repo && (
            <a
              href={server.repo}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-line px-4 py-3 text-note text-muted transition hover:border-brand/40 hover:text-fg"
            >
              源码仓库 <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <p className="px-1 text-label leading-relaxed text-dim">
            本页信息按官方 MCP Registry 元数据与公开资料整理，版本会持续更新，请以服务方为准。
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-section font-semibold">同类服务</h2>
            <Link
              href={`/mcp?category=${encodeURIComponent(server.category)}#servers`}
              className="text-label text-muted hover:text-brand"
            >
              查看全部{mcpCategoryLabels[server.category]} →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => (
              <McpCard key={s.slug} server={s} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}