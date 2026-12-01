import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Model } from "@/lib/types";
import { formatPerMillion, parsePrice } from "@/lib/price";
import { formatContext } from "@/lib/format";
import { benchDelta } from "@/lib/peers";

function Price({ label, value }: { label: string; value?: string | null }) {
  const p = parsePrice(value);
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[10.5px] text-dim">{label}</span>
      <span className="font-mono text-[12px] text-fg/90">{formatPerMillion(p)}</span>
    </div>
  );
}

export function PeerStrip({ current, peers }: { current: Model; peers: Model[] }) {
  if (!peers.length) return null;
  return (
    <div className="no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
      {peers.map((m) => {
        const delta = benchDelta(current, m);
        return (
          <div
            key={m.slug}
            className="w-[260px] shrink-0 snap-start rounded-xl border border-line bg-panel p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <Link
                href={`/models/${m.slug}`}
                className="min-w-0 text-[13.5px] font-semibold hover:text-brand"
              >
                <span className="block truncate">{m.name}</span>
              </Link>
              <span className="shrink-0 rounded border border-line bg-panel-2 px-1.5 py-0.5 text-[10px] text-dim">
                {m.releaseDate}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-dim">{m.vendor}</p>

            <div className="mt-3 space-y-1.5">
              <Price label="输入/百万" value={m.priceIn} />
              <Price label="输出/百万" value={m.priceOut} />
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[10.5px] text-dim">上下文</span>
                <span className="font-mono text-[12px] text-fg/90">
                  {formatContext(m.context)}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
              <span className="text-[11px] text-dim">
                {delta === null ? (
                  "无共同跑分"
                ) : (
                  <span className={delta > 0 ? "text-brand" : delta < 0 ? "text-closed" : "text-muted"}>
                    跑分 {delta > 0 ? "+" : ""}
                    {delta}（当前模型）
                  </span>
                )}
              </span>
              <Link
                href={`/compare/?m=${current.slug},${m.slug}`}
                className="inline-flex items-center gap-1 text-[11.5px] text-muted hover:text-brand"
              >
                去对比
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
