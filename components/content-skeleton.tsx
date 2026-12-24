import { Skeleton } from "@/components/ui/skeleton";

/**
 * 列表页（模型 / Agent / MCP / Skill）的骨架屏：与真实布局同构——
 * 一行搜索框、一行下拉、一排筛选胶囊、下面卡片网格。
 * 出现在 <Suspense fallback> 里，只在数据未就绪的那一小段时间可见。
 */
export function ExplorerSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div role="status" aria-label="正在加载列表">
      <Skeleton className="h-9 w-full max-w-md rounded-lg" />

      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton className="h-9 w-36 rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-16 rounded-full" />
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="rounded-xl border border-line bg-panel p-4">
            <div className="flex items-start justify-between gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-3 w-24" />
            <Skeleton className="mt-3 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-4/5" />
            <div className="mt-4 flex gap-1.5">
              <Skeleton className="h-4 w-10 rounded-full" />
              <Skeleton className="h-4 w-12 rounded-full" />
              <Skeleton className="h-4 w-8 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 资讯页骨架：一排时间窗胶囊 + 带日期的条目行 */
export function NewsSkeleton({
  rows = 6,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={className} role="status" aria-label="正在加载资讯">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-16 rounded-full" />
        ))}
      </div>

      <div className="mt-5 divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-panel/60">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="p-3 md:p-4">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-14 rounded-full" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="mt-2.5 h-3.5 w-full" />
            <Skeleton className="mt-1.5 h-3.5 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
