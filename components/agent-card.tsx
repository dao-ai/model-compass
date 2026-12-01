import Link from "next/link";
import type { AgentProduct } from "@/lib/types";
import { categoryLabels, pricingLabels } from "@/data/agents";
import { Tag } from "@/components/model-card";

export function AgentCard({ agent }: { agent: AgentProduct }) {
  return (
    <Link
      href={`/agents/${agent.slug}`}
      className="card-hover flex h-full flex-col rounded-xl border border-line bg-panel p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold tracking-tight">
            {agent.name}
          </div>
          <div className="mt-0.5 text-[12px] text-muted">
            {agent.vendor} · {categoryLabels[agent.category]}
            <span className="ml-1.5 font-mono text-[10.5px] text-dim">
              {agent.releaseDate}
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-brand/25 bg-brand/10 px-2 py-0.5 text-[10.5px] text-brand">
          {pricingLabels[agent.pricing]}
        </span>
      </div>

      <p className="mt-3 line-clamp-3 text-[12.5px] leading-relaxed text-muted">
        {agent.summary}
      </p>

      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {agent.tags.slice(0, 3).map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
      </div>
    </Link>
  );
}
