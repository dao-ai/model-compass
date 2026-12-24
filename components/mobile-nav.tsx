"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const links = [
  { href: "/models", label: "模型库" },
  { href: "/agents", label: "Agent 库" },
  { href: "/hardware", label: "智能硬件" },
  { href: "/mcp", label: "MCP 服务" },
  { href: "/skills", label: "Skills" },
  { href: "/news", label: "资讯" },
  { href: "/compare", label: "对比" },
  { href: "/resources", label: "资源" },
];

/**
 * 移动端导航：手写抽屉换成 Sheet（Radix Dialog）。
 * 焦点锁定、Esc 关闭、背景滚动锁定、aria-modal、关闭后焦点回到触发按钮都由 Radix 负责。
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // 路由变化后收起面板（点链接跳转、浏览器前进后退都覆盖）
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    // 导航加到 8 项后 md 宽度放不下，抽屉的断点与 SiteNav 的 lg 对齐
    <div className="lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="打开菜单"
          >
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>

        <SheetContent
          side="right"
          aria-describedby={undefined}
          className="w-[82%] max-w-xs gap-0"
        >
          <SheetTitle className="sr-only">站点导航</SheetTitle>
          <nav className="flex flex-col gap-1 px-3 pb-8 pt-14" aria-label="移动端导航">
            {links.map((l) => {
              const active =
                pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-2.5 text-body transition",
                    active
                      ? "bg-brand/10 font-medium text-brand"
                      : "text-muted hover:bg-panel-2 hover:text-fg",
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
