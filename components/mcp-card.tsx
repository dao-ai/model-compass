import Link from "next/link";
import { Globe, Terminal } from "lucide-react";
import type { McpServer } from "@/lib/types";
import { mcpCategoryLabels } from "@/data/mcp";
import { installMode } from "@/lib/mcp";

/** MCP 服务卡片：一眼看清「能干什么 / 怎么连 / 要不要 Key」 */
export function McpCard({ server }: { server: McpServer }) {
  const remote = installMode(server) === "remote";
  return (
    <Link
      href={`/mcp/${server.slug}`}
      className="card-hover group flex h-full flex-col rounded-xl border border-line bg-panel p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-body font-semibold tracking-tight">
            {server.name}
          </div>
          <div className="mt-0.5 truncate text-label text-muted">
            {server.publisher} · {mcpCategoryLabels[server.category]}
          </div>
        </div>
        {server.official && (
          <span className="shrink-0 rounded-full border border-open/30 bg-open/10 px-2 py-0.5 text-caption text-open">
            官方
          </span>
        )}
      </div>

      <p className="mt-3 line-clamp-2 text-note leading-relaxed text-muted">
        {server.summary}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/70 pt-3 text-label">
        <div>
          <div className="text-dim">连接方式</div>
          <div className="mt-0.5 inline-flex items-center gap-1 text-fg/90">
            {remote ? (
              <>
                <Globe className="h-3 w-3 text-brand" /> 远程，粘贴即用
              </>
            ) : (
              <>
                <Terminal className="h-3 w-3 text-muted" /> 本地运行
              </>
            )}
          </div>
        </div>
        <div>
          <div className="text-dim">密钥</div>
          <div className="mt-0.5 text-fg/90">
            {server.auth === "none"
              ? "免 Key"
              : server.auth === "optional"
                ? "Key 可选"
                : server.auth === "oauth"
                  ? "网页授权"
                  : "需 API Key"}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {server.access === "read-write" && (
          <span
            className="rounded-full border border-legacy/30 bg-legacy/10 px-2 py-0.5 text-caption text-legacy"
            title="接入后 AI 可能改动你的数据"
          >
            可读写
          </span>
        )}
        {server.tags.slice(0, 3).map((t) => (
          <span
            key={t}
            className="rounded-full border border-line bg-panel-2 px-2 py-0.5 text-caption text-muted"
          >
            {t}
          </span>
        ))}
      </div>
    </Link>
  );
}