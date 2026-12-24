import * as React from "react";

import { cn } from "@/lib/utils";

/** 输入框：高 44px、panel 底、focus 时品牌色描边，与站内搜索框一致 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-line bg-panel px-3 py-2 text-note text-fg transition-colors",
        "placeholder:text-dim",
        "focus:border-brand/50 focus:bg-panel-2",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-retired/60",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
