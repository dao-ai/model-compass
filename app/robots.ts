import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// 静态导出要求：Metadata Route 必须显式声明为 force-static
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
