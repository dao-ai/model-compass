import * as React from "react";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

/**
 * shadcn/ui Pagination，字号与圆角已对齐本项目 token（text-label / rounded-lg）。
 *
 * CLI 在 Windows 非交互环境下会因为 button.tsx 已存在而中断，本文件按官方源码落地后
 * 手改字号；后续 `npx shadcn@latest add` 再遇到同名文件时不要覆盖 button.tsx。
 *
 * 与官方版的差异只有两点：`PaginationLink` 渲染成 `<button>`（静态站里翻页是客户端状态，
 * 不是链接，避免误出 <a href="#">）；读屏名统一中文（分页 / 上一页 / 下一页 / 更多页）。
 */
function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="分页"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  );
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex flex-row items-center gap-1", className)}
      {...props}
    />
  );
}

function PaginationItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li data-slot="pagination-item" className={cn("", className)} {...props} />
  );
}

function PaginationLink({
  className,
  isActive,
  ...props
}: React.ComponentProps<"button"> & { isActive?: boolean }) {
  return (
    <button
      type="button"
      data-slot="pagination-link"
      data-active={isActive ? "true" : undefined}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        buttonVariants({ variant: isActive ? "outline" : "ghost", size: "icon-sm" }),
        "font-mono text-label tabular-nums",
        isActive && "border-brand/50 bg-panel-2 text-fg",
        className,
      )}
      {...props}
    />
  );
}

function PaginationPrevious({
  className,
  label = "上一页",
  ...props
}: React.ComponentProps<"button"> & { label?: string }) {
  return (
    <button
      type="button"
      data-slot="pagination-previous"
      aria-label={label}
      className={cn(
        buttonVariants({ variant: "ghost", size: "sm" }),
        "gap-1 pl-2.5 text-label text-muted",
        className,
      )}
      {...props}
    >
      <ChevronLeft data-icon="inline-start" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function PaginationNext({
  className,
  label = "下一页",
  ...props
}: React.ComponentProps<"button"> & { label?: string }) {
  return (
    <button
      type="button"
      data-slot="pagination-next"
      aria-label={label}
      className={cn(
        buttonVariants({ variant: "ghost", size: "sm" }),
        "gap-1 pr-2.5 text-label text-muted",
        className,
      )}
      {...props}
    >
      <span className="hidden sm:inline">{label}</span>
      <ChevronRight data-icon="inline-end" />
    </button>
  );
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "flex size-8 items-center justify-center text-dim",
        className,
      )}
      {...props}
    >
      <MoreHorizontal className="size-4" />
      <span className="sr-only">更多页</span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
};
