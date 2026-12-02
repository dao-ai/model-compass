/**
 * 站点级常量。部署在 GitHub Pages 子路径下，绝对 URL 统一从这里取，
 * 换域名时只改这一处（或设 NEXT_PUBLIC_SITE_URL 环境变量）。
 */
export const SITE_NAME = "模型罗盘";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://dao-ai.github.io/model-compass"
).replace(/\/$/, "");

/**
 * metadataBase 用 origin（不含 basePath 子路径）。
 * Next.js 静态导出会自动对元数据里的图片路径拼一次 basePath；
 * 若 metadataBase 已含子路径，就会拼成双前缀导致 404。
 */
export const SITE_ORIGIN = new URL(SITE_URL).origin;

export const SITE_DESCRIPTION =
  "汇总主流大模型、AI Agent 产品与行业动态的中文选型索引站，支持按类型、厂商、开源状态筛选与横向对比。";
