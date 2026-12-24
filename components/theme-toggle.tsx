"use client";

import { Moon, Sun } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** 与 app/layout.tsx 里防闪烁脚本共用的存储键 */
const STORAGE_KEY = "model-compass-theme";

/**
 * 深浅色主题切换。
 * 图标显隐由 html 上的 data-theme 通过 CSS 控制，组件本身不持有状态，
 * 因此静态导出下不存在 hydration 不一致的问题。
 */
export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 隐私模式或禁用存储时忽略，本次切换仍然生效
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={toggle}
          aria-label="切换深浅色主题"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted transition hover:border-brand/40 hover:text-fg"
        >
          <Sun className="theme-icon-sun h-4 w-4" aria-hidden="true" />
          <Moon className="theme-icon-moon h-4 w-4" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent>切换深浅色主题</TooltipContent>
    </Tooltip>
  );
}
