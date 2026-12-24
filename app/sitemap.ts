import type { MetadataRoute } from "next";
import {
  getAgents,
  getHardware,
  getMcpServers,
  getModels,
  getSkills,
} from "@/lib/store";
import { SITE_URL } from "@/lib/site";
import { agentsVerifiedAt } from "@/data/agents";
import { mcpVerifiedAt } from "@/data/mcp";
import { skillsVerifiedAt } from "@/data/skills";
import { hardwareVerifiedAt } from "@/data/hardware";

// 静态导出要求：Metadata Route 必须显式声明为 force-static
export const dynamic = "force-static";

/** 静态 sitemap：主导航页 + 全部模型/Agent/硬件详情页（构建时生成） */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [models, agents, mcp, skills, hardware] = await Promise.all([
    getModels(),
    getAgents(),
    getMcpServers(),
    getSkills(),
    getHardware(),
  ]);
  const lastModified = new Date();

  const staticRoutes = [
    { path: "", changeFrequency: "daily" as const, priority: 1 },
    { path: "/models", changeFrequency: "daily" as const, priority: 0.9 },
    { path: "/agents", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/hardware", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/mcp", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/mcp/guide", changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/skills", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/news", changeFrequency: "daily" as const, priority: 0.8 },
    { path: "/compare", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/resources", changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/sources", changeFrequency: "weekly" as const, priority: 0.5 },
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

  // Agent 是在线产品，没有逐条版本日期；用整批资料核对月份作为 lastModified，
  // 比用产品上线年份更贴近页面内容的实际更新时点。
  const agentRoutes = agents.map((a) => ({
    url: `${SITE_URL}/agents/${a.slug}/`,
    lastModified: new Date(`${agentsVerifiedAt}-01`),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const mcpRoutes = mcp.map((s) => ({
    url: `${SITE_URL}/mcp/${s.slug}/`,
    lastModified: new Date(`${mcpVerifiedAt}-01`),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const skillRoutes = skills.map((s) => ({
    url: `${SITE_URL}/skills/${s.slug}/`,
    lastModified: new Date(`${skillsVerifiedAt.slice(0, 7)}-01`),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  // 硬件与 Agent 同为「在售/在研」的实物或服务，同样用整批核对月份做 lastModified
  const hardwareRoutes = hardware.map((h) => ({
    url: `${SITE_URL}/hardware/${h.slug}/`,
    lastModified: new Date(`${hardwareVerifiedAt}-01`),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [
    ...staticRoutes,
    ...modelRoutes,
    ...agentRoutes,
    ...hardwareRoutes,
    ...mcpRoutes,
    ...skillRoutes,
  ];
}
