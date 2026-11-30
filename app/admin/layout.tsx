import Link from "next/link";
import type { ReactNode } from "react";
import { KIND_LABELS, type Kind } from "@/lib/store";

export const metadata = {
  title: "后台录入｜模型罗盘",
};

const KINDS: Kind[] = ["model", "agent", "news", "resource"];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-dim">
            <Link href="/" className="hover:text-brand">
              模型罗盘
            </Link>
            <span>/</span>
            <span className="text-muted">后台</span>
          </div>
          <h1 className="mt-2 text-[22px] font-semibold tracking-tight">内容录入</h1>
          <p className="mt-1.5 text-[12.5px] text-muted">
            改完即写入 SQLite，并自动刷新前台页面。数据源在主库，JSON 只在库为空时兜底。
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-line bg-panel px-3 py-1.5 text-[12.5px] text-muted transition hover:border-brand/30 hover:text-fg"
        >
          回到站点
        </Link>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <Link
            key={k}
            href={`/admin/${k}`}
            className="rounded-full border border-line bg-panel px-3 py-1 text-[12.5px] text-muted transition hover:border-brand/30 hover:text-fg"
          >
            {KIND_LABELS[k]}
          </Link>
        ))}
      </nav>

      <div className="mt-8">{children}</div>
    </div>
  );
}
