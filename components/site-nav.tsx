import Link from "next/link";
import { Sparkles } from "lucide-react";

const links = [
  { href: "/models", label: "模型库" },
  { href: "/agents", label: "Agent 库" },
  { href: "/news", label: "资讯" },
  { href: "/compare", label: "对比" },
  { href: "/resources", label: "资源" },
];

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-ink">
            <Sparkles className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">
            模型罗盘
            <span className="ml-2 hidden text-xs font-normal text-dim sm:inline">
              Model Compass
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-1.5 text-[13.5px] text-muted transition hover:bg-panel-2 hover:text-fg"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <Link
            href="/models"
            className="hidden rounded-lg border border-line px-3 py-1.5 text-[13px] text-muted transition hover:border-brand/40 hover:text-fg sm:block"
          >
            搜索模型
          </Link>
          <Link
            href="/submit"
            className="rounded-lg bg-brand/10 px-3 py-1.5 text-[13px] font-medium text-brand transition hover:bg-brand/20"
          >
            提交收录
          </Link>
        </div>
      </div>
    </header>
  );
}
