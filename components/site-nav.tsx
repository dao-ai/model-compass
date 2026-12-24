import Link from "next/link";
import { Github, Sparkles } from "lucide-react";
import { MobileNav } from "./mobile-nav";
import { ThemeToggle } from "./theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-ink/80 backdrop-blur-xl">
      <div className="page-shell flex h-16 items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-ink">
            <Sparkles className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <span className="text-body font-semibold tracking-tight">
            模型罗盘
            <span className="ml-2 hidden text-xs font-normal text-dim sm:inline">
              Model Compass
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-2.5 py-1.5 text-note text-muted transition hover:bg-panel-2 hover:text-fg"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <Link
            href="/models"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              // 导航加到 8 项后，lg 宽度只剩给链接的余量，这颗按钮从 xl 起才显示
              "hidden px-3 xl:inline-flex",
            )}
          >
            搜索模型
          </Link>
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href="https://github.com/dao-ai/model-compass"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub 仓库"
                className={buttonVariants({ variant: "outline", size: "icon" })}
              >
                <Github data-icon="inline-start" />
              </a>
            </TooltipTrigger>
            <TooltipContent>GitHub 仓库</TooltipContent>
          </Tooltip>
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
