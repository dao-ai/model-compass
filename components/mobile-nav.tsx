"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/models", label: "模型库" },
  { href: "/agents", label: "Agent 库" },
  { href: "/mcp", label: "MCP 服务" },
  { href: "/skills", label: "Skills" },
  { href: "/news", label: "资讯" },
  { href: "/compare", label: "对比" },
  { href: "/resources", label: "资源" },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // 路由变化后收起菜单（点链接跳转、浏览器前进后退都覆盖）
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // 按 Esc 关闭
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "关闭菜单" : "打开菜单"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted transition hover:border-brand/40 hover:text-fg"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-16 border-b border-line/80 bg-ink/95 px-5 py-3 shadow-xl backdrop-blur-xl"
        >
          <nav className="flex flex-col" aria-label="移动端导航">
            {links.map((l) => {
              const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-md px-3 py-2.5 text-body transition ${
                    active
                      ? "bg-brand/10 font-medium text-brand"
                      : "text-muted hover:bg-panel-2 hover:text-fg"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
