import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * shadcn/ui Button，字号与圆角已对齐本项目 token（text-note / rounded-lg）。
 * 焦点样式沿用 globals.css 里的全局 outline 规则，组件内不再画 ring，避免双重描边。
 *
 * 图标约定（见 .agents/skills/shadcn/rules/icons.md）：调用方给图标加
 * data-icon="inline-start" / "inline-end"，不要再写 size-4、mr-2 这类尺寸与间距类，
 * 尺寸由 [&_svg:not([class*='size-'])]:size-4 兜住，间距由 gap-2 负责。
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-note font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** 品牌实心：主要操作（加入对比、提交） */
        default: "bg-brand text-ink hover:bg-brand/90",
        /** 描边：次级操作，与站点现有按钮视觉一致 */
        outline:
          "border border-line bg-panel text-muted hover:border-brand/40 hover:text-fg",
        /** 次级底色 */
        secondary: "bg-panel-2 text-fg hover:bg-panel-2/80",
        /** 无边框：图标按钮、行内操作 */
        ghost: "text-muted hover:bg-panel-2 hover:text-fg",
        destructive: "bg-retired/15 text-retired hover:bg-retired/25",
        link: "text-brand underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        /** 行内小按钮，与站点 text-caption 标签同一档 */
        xs: "h-6 gap-1 rounded-lg px-2 text-caption has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-lg px-3 has-[>svg]:px-2.5",
        lg: "h-11 rounded-xl px-6 has-[>svg]:px-4",
        /** 与站内 h-9 w-9 图标按钮一致 */
        icon: "size-9",
        "icon-xs": "size-6 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-10 rounded-xl",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
