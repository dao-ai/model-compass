"use client";

import * as React from "react";
import { Toggle as TogglePrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * 二态按钮。视觉对齐站内原有的筛选 Chip：
 * 未选中是描边 + 灰字，选中（data-state=on）是品牌色描边 + 品牌色文字。
 */
const toggleVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border whitespace-nowrap text-label transition-colors hover:border-brand/30 hover:text-fg disabled:pointer-events-none disabled:opacity-50 data-[state=on]:border-brand/40 data-[state=on]:bg-brand/15 data-[state=on]:text-brand data-[state=on]:hover:text-brand [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default: "border-line bg-panel text-muted",
        outline: "border-line bg-transparent text-muted",
        /** 次要分组（如「产品形态 / 付费模式」）用更弱的灰字，与主分类区分层级 */
        subtle: "border-line bg-panel text-dim",
      },
      size: {
        default: "h-6 px-3",
        sm: "h-5 px-2.5",
        lg: "h-7 px-3.5",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Toggle({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> &
  VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
