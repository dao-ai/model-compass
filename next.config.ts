import type { NextConfig } from "next";

const isExport = process.env.NEXT_EXPORT === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    unoptimized: isExport,
  },
  // 静态导出用于 GitHub Pages：站点没有后台和数据库，data/*.json 构建时烤进 HTML
  ...(isExport
    ? {
        output: "export" as const,
        trailingSlash: true,
        // Pages 挂在 /<repo-name>/ 子路径下，资源与内部链接都要带前缀
        basePath: process.env.NEXT_BASE_PATH || undefined,
        assetPrefix: process.env.NEXT_BASE_PATH || undefined,
      }
    : {}),
};

export default nextConfig;
