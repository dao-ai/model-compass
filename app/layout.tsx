import type { Metadata } from "next";
import "./globals.css";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SITE_DESCRIPTION, SITE_NAME, SITE_ORIGIN, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: `${SITE_NAME} · 模型 / Agent / AI 动态`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: ["大模型", "AI Agent", "模型对比", "AI 工具", "LLM", "Agent Skills", "Claude Skills", "SKILL.md"],
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} · 模型 / Agent / AI 动态`,
    description: SITE_DESCRIPTION,
    // metadataBase 是 origin，Next.js 会自动拼一次 basePath（/model-compass）
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} · 模型 / Agent / AI 动态`,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="zh-CN"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="relative min-h-screen antialiased">
        {/* 首屏绘制前同步应用已保存的主题，避免刷新时先闪一下默认深色 */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('model-compass-theme');document.documentElement.dataset.theme=(t==='light'||t==='dark')?t:'dark'}catch(e){}",
          }}
        />
        <div className="relative z-10">
          <TooltipProvider delayDuration={300}>
            <SiteNav />
            {children}
            <SiteFooter />
          </TooltipProvider>
        </div>
      </body>
    </html>
  );
}
