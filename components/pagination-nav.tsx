"use client";

import { cn } from "@/lib/utils";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export const DEFAULT_PAGE_SIZE = 24;

type PageItem = number | "gap-left" | "gap-right";

/**
 * 页码窗口：首末页常显，当前页左右各留一页，中间断档用省略号。
 * 总页数不多（≤7）时直接全列，避免出现没有意义的省略号。
 */
export function buildPageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const keep = new Set<number>([1, pageCount, page]);
  // 靠近两端时多补一格，避免出现「1 … 3 4 5」这种只有两个数字的窄窗口
  if (page <= 3) [2, 3, 4].forEach((n) => keep.add(n));
  if (page >= pageCount - 2) {
    [pageCount - 3, pageCount - 2, pageCount - 1].forEach((n) => keep.add(n));
  }
  if (page - 1 > 1) keep.add(page - 1);
  if (page + 1 < pageCount) keep.add(page + 1);

  const pages = Array.from(keep)
    .filter((n) => n >= 1 && n <= pageCount)
    .sort((a, b) => a - b);

  const items: PageItem[] = [];
  pages.forEach((n, i) => {
    const prev = pages[i - 1];
    if (prev !== undefined && n - prev > 1) {
      items.push(prev === 1 ? "gap-left" : "gap-right");
    }
    items.push(n);
  });
  return items;
}

/**
 * 列表页通用分页条：页码 + 上一页/下一页，状态由调用方持有并回写 URL。
 * 静态站没有服务端分页，全部在客户端 slice，所以这里只做展示与回调。
 */
export function PaginationNav({
  page,
  pageCount,
  onPageChange,
  className,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const items = buildPageItems(page, pageCount);

  return (
    <Pagination className={cn("mt-8", className)}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          />
        </PaginationItem>

        {items.map((item, i) =>
          typeof item === "number" ? (
            <PaginationItem key={item} className="hidden sm:block">
              <PaginationLink
                isActive={item === page}
                aria-label={`第 ${item} 页`}
                onClick={() => onPageChange(item)}
              >
                {item}
              </PaginationLink>
            </PaginationItem>
          ) : (
            <PaginationItem key={`${item}-${i}`} className="hidden sm:block">
              <PaginationEllipsis />
            </PaginationItem>
          ),
        )}

        {/* 窄屏只留「当前页 / 总页数」，页码按钮隐藏省地方 */}
        <PaginationItem className="sm:hidden">
          <span className="px-2 font-mono text-label tabular-nums text-muted">
            {page} / {pageCount}
          </span>
        </PaginationItem>

        <PaginationItem>
          <PaginationNext
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
