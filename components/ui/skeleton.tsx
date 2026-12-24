import { cn } from "@/lib/utils";

/** 骨架屏：数据未就绪时的占位块，替代「加载中…」纯文本。
 * 底色用 fg/10 而不是 panel-2：panel-2 在深色主题下几乎和卡片同色，看不出"在加载"。 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-lg bg-fg/10", className)}
      {...props}
    />
  );
}

export { Skeleton };
