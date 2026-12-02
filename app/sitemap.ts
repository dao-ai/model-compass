import type { MetadataRoute } from "next";
import { getAgents, getModels } from "@/lib/store";
import { SITE_URL } from "@/lib/site";

// 静态导出要求：Metadata Route 必须显式声明为 force-static
export const dynamic = "force-static";

/** 静态 sitemap：主导航页 + 全部模型/Agent 详情页（构建时生成） */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [models, agents] = await Promise.all([getModels(), getAgents()]);
  const lastModified = new Date();

  const staticRoutes = [
    { path: "", changeFrequency: "daily" as const, priority: 1 },
    { path: "/models", changeFrequency: "daily" as const, priority: 0.9 },
    { path: "/agents", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/news", changeFrequency: "daily" as const, priority: 0.8 },
    { path: "/compare", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/resources", changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/sources", changeFrequency: "weekly" as const, priority: 0.5 },
    { path: "/submit", changeFrequency: "monthly" as const, priority: 0.4 },
  ].map((r) => ({
    url: `${SITE_URL}${r.path}/`,
    lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  const modelRoutes = models.map((m) => ({
    url: `${SITE_URL}/models/${m.slug}/`,
    lastModified: new Date(`${m.updated}-01`),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const agentRoutes = agents.map((a) => ({
    url: `${SITE_URL}/agents/${a.slug}/`,
    lastModified: new Date(`${a.releaseDate}-01`),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...modelRoutes, ...agentRoutes];
}
