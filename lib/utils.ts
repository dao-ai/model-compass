import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * 项目把字号也定义成了命名 token（--text-label: 12px 等，见 globals.css）。
 * tailwind-merge 默认无法区分 `text-label`（字号）与 `text-muted`（文字色），
 * 会把前者当成颜色类删掉，导致 shadcn 组件里的字号整体回退到 16px。
 * 这里把项目的字号 token 显式登记进 font-size 分组。
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["caption", "label", "note", "body", "section", "title", "display", "hero"] },
      ],
    },
  },
});

/** shadcn/ui 约定的类名合并工具：clsx 拼条件类，twMerge 消解冲突的 Tailwind 类 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
