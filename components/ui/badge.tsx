import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/** 标签/状态徽章：替代各卡片里手写的 rounded-full border px-2 py-0.5 text-caption */
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-caption whitespace-nowrap transition-colors [&>svg]:size-3 [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "border-line bg-panel-2 text-muted",
        /** 品牌色：类型、分类 */
        brand: "border-brand/40 bg-brand/15 text-brand",
        /** 次级品牌色（紫）：文档、辅助分类 */
        brand2: "border-brand-2/40 bg-brand-2/15 text-brand-2",
        /** 中性描边，无底色 */
        outline: "border-line text-muted",
        /** 开源 / 正向状态 */
        open: "border-open/40 bg-open/10 text-open",
        /** 闭源 / 提醒状态 */
        closed: "border-closed/40 bg-closed/10 text-closed",
        retired: "border-retired/40 bg-retired/10 text-retired",
        legacy: "border-legacy/40 bg-legacy/10 text-legacy",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";
  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
