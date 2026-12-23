import Link from "next/link";
import type { AgentProduct } from "@/lib/types";
import { categoryLabels, kindLabels, pricingLabels } from "@/data/agents";
import { Tag } from "@/components/model-card";

export function AgentCard({ agent }: { agent: AgentProduct }) {
  const platforms = agent.platforms ?? [];
  return (
    <Link
      href={`/agents/${agent.slug}`}
      className="card-hover flex h-full flex-col rounded-xl border border-line bg-panel p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-body font-semibold tracking-tight">
            {agent.name}
          </div>
          <div className="mt-0.5 text-label text-muted">
            {agent.vendor} · {categoryLabels[agent.category]} · {kindLabels[agent.kind]}
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-brand/25 bg-brand/10 px-2 py-0.5 text-caption text-brand">
          {pricingLabels[agent.pricing]}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-note leading-relaxed text-muted">
        {agent.summary}
      </p>

      {/* 与 ModelCard 同构的两格数据：能力载体 + 时间 */}
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/70 pt-3 text-label">
        <div>
          <div className="text-dim">平台</div>
          <div
            className="mt-0.5 truncate text-fg/90"
            title={platforms.join(" / ")}
          >
            {platforms[0] ?? "—"}
            {platforms.length > 1 && (
              <span className="ml-1 text-dim">+{platforms.length - 1}</span>
            )}
          </div>
        </div>
        <div>
          <div className="text-dim">上线</div>
          <div className="mt-0.5 font-mono text-fg/90">{agent.releaseDate}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {agent.tags.slice(0, 3).map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
      </div>
    </Link>
  );
}
