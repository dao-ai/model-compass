import Image from "next/image";
import Link from "next/link";
import type { Hardware } from "@/lib/types";
import {
  hardwareCategoryLabels,
  hardwareStatusLabels,
  hardwareVerifiedAt,
} from "@/data/hardware";
import { Badge } from "@/components/ui/badge";
import { Tag } from "@/components/model-card";
import { isPlannedNode, nodeMonth } from "@/lib/format";

/** 状态徽章的配色：能买到的最好认，临床阶段的最需要区分 */
const statusVariant: Record<
  Hardware["status"],
  "open" | "brand" | "closed" | "brand2" | "retired"
> = {
  mass: "open",
  pilot: "brand",
  preorder: "closed",
  research: "brand2",
  archived: "retired",
};

export function HardwareStatusBadge({ status }: { status: Hardware["status"] }) {
  return (
    <Badge variant={statusVariant[status]}>{hardwareStatusLabels[status]}</Badge>
  );
}

export function HardwareCard({ item }: { item: Hardware }) {
  return (
    <Link
      href={`/hardware/${item.slug}`}
      className="card-hover flex h-full flex-col rounded-xl border border-line bg-panel p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-body font-semibold tracking-tight">
            {item.name}
          </div>
          <div className="mt-0.5 truncate text-label text-muted">
            {item.vendor} · {hardwareCategoryLabels[item.category]}
          </div>
        </div>
        <HardwareStatusBadge status={item.status} />
      </div>

      {item.image ? (
        <div className="mt-3 overflow-hidden rounded-lg border border-line/70 bg-ink">
          <Image
            src={item.image}
            alt={`${item.name} 产品图`}
            width={1000}
            height={667}
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 340px"
            className="h-auto w-full"
          />
        </div>
      ) : null}

      <p className="mt-3 line-clamp-2 text-note leading-relaxed text-muted">
        {item.summary}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/70 pt-3 text-label">
        <div className="min-w-0">
          <div className="text-dim">参考价</div>
          <div className="mt-0.5 truncate text-fg/90" title={item.price ?? "未公布"}>
            {item.price ?? "未公布"}
          </div>
        </div>
        {/* 逐条印「核对月份」没有区分度（整批同月），卡片改放节点：
            它与「最新节点」排序同源，卡片上的时间即排序依据。
            原始字段可能带说明（如「2026-09（首批交付）」），卡片只取 YYYY-MM，全文放 title */}
        <div className="min-w-0">
          <div className="text-dim">节点</div>
          <div
            className="mt-0.5 flex items-center gap-1 text-fg/90"
            title={item.releaseDate ?? "未公开"}
          >
            <span className="truncate font-mono">
              {nodeMonth(item.releaseDate) || "未公开"}
            </span>
            {isPlannedNode(item.releaseDate, hardwareVerifiedAt) ? (
              <span className="shrink-0 rounded-sm border border-line px-1 text-[10px] leading-4 text-dim">
                计划
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {item.tags.slice(0, 3).map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
      </div>
    </Link>
  );
}
