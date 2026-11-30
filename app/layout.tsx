import type { Metadata } from "next";
import "./globals.css";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: {
    default: "模型罗盘 · 模型 / Agent / AI 动态",
    template: "%s · 模型罗盘",
  },
  description:
    "汇总主流大模型、AI Agent 产品与行业动态的中文选型索引站，支持按类型、厂商、开源状态筛选与横向对比。",
  keywords: ["大模型", "AI Agent", "模型对比", "AI 工具", "LLM"],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="relative min-h-screen antialiased">
        <div className="relative z-10">
          <SiteNav />
          {children}
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
