import Link from "next/link";
import type { Model } from "@/lib/types";
import { modelTypeLabels } from "@/data/models";
import { formatContext } from "@/lib/format";

export function Tag({ children }: { children: React.ReactNode }) {
  const label = String(children);
  if (label === "已停用") {
    return (
      <span className="rounded-full border border-retired/30 bg-retired/10 px-2 py-0.5 text-caption text-retired">
        已停用
      </span>
    );
  }
  if (label === "上一代") {
    return (
      <span className="rounded-full border border-legacy/30 bg-legacy/10 px-2 py-0.5 text-caption text-legacy">
        上一代
      </span>
    );
  }
  return (
    <span className="rounded-full border border-line bg-panel-2 px-2 py-0.5 text-caption text-muted">
      {children}
    </span>
  );
}

export function OpennessDot({ openness }: { openness: Model["openness"] }) {
  const open = openness === "open";
  return (
    <span className="inline-flex items-center gap-1.5 text-caption">
      <span
        className={
          open
            ? "h-1.5 w-1.5 rounded-full bg-open"
            : "h-1.5 w-1.5 rounded-full bg-closed"
        }
      />
      <span className={open ? "text-open" : "text-closed"}>
        {open ? "开源" : "闭源"}
      </span>
    </span>
  );
}

export function ModelCard({ model }: { model: Model }) {
  const retired = model.tags.includes("已停用");
  return (
    <Link
      href={`/models/${model.slug}`}
      className={
        retired
          ? "card-hover group flex h-full flex-col rounded-xl border border-line bg-panel p-4 opacity-60"
          : "card-hover group flex h-full flex-col rounded-xl border border-line bg-panel p-4"
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-body font-semibold tracking-tight">
            {model.name}
          </div>
          <div className="mt-0.5 text-label text-muted">
            {model.vendor} · {modelTypeLabels[model.type]}
          </div>
        </div>
        <OpennessDot openness={model.openness} />
      </div>

      <p className="mt-3 line-clamp-2 text-note leading-relaxed text-muted">
        {model.summary}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/70 pt-3 text-label">
        <div>
          <div className="text-dim">上下文</div>
          <div className="mt-0.5 font-mono text-fg/90">
            {formatContext(model.context)}
          </div>
        </div>
        <div>
          <div className="text-dim">更新</div>
          <div className="mt-0.5 font-mono text-fg/90">{model.updated}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {model.tags.slice(0, 3).map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
      </div>
    </Link>
  );
}
