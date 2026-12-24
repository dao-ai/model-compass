/**
 * 数据访问层。
 *
 * 唯一真源就是 data/*.json：站点是静态生成，构建时把 JSON 直接烤进 HTML。
 * 本地改完 JSON、刷新 dev 就能看到；发布跑一次 deploy 即可，中间没有数据库这一层。
 * 页面只依赖这些函数，将来真要换数据源也不用挨个页面改。
 */
import models from "@/data/models.json";
import agents from "@/data/agents.json";
import news from "@/data/news.json";
import resources from "@/data/resources.json";
import mcpServers from "@/data/mcp-servers.json";
import mcpVerifyReport from "@/data/mcp-verify-report.json";
import skills from "@/data/skills.json";
import hardware from "@/data/hardware.json";
import type {
  AgentProduct,
  Hardware,
  McpServer,
  McpVerifyReport,
  Model,
  NewsItem,
  Resource,
  Skill,
} from "@/lib/types";

export type Kind = "model" | "agent" | "news" | "resource";

export const KIND_LABELS: Record<Kind, string> = {
  model: "模型",
  agent: "Agent",
  news: "资讯",
  resource: "资源",
};

export async function getModels(): Promise<Model[]> {
  return models as Model[];
}

export async function getModel(slug: string): Promise<Model | undefined> {
  return (models as Model[]).find((m) => m.slug === slug);
}

export async function getAgents(): Promise<AgentProduct[]> {
  return agents as AgentProduct[];
}

export async function getAgent(slug: string): Promise<AgentProduct | undefined> {
  return (agents as AgentProduct[]).find((a) => a.slug === slug);
}

export async function getManualNews(): Promise<NewsItem[]> {
  return news as NewsItem[];
}

export async function getResources(): Promise<Resource[]> {
  return resources as Resource[];
}

export async function getMcpServers(): Promise<McpServer[]> {
  return mcpServers as McpServer[];
}

export async function getMcpServer(slug: string): Promise<McpServer | undefined> {
  return (mcpServers as McpServer[]).find((s) => s.slug === slug);
}

export async function getMcpVerifyReport(): Promise<McpVerifyReport> {
  return mcpVerifyReport as McpVerifyReport;
}

export async function getSkills(): Promise<Skill[]> {
  return skills as Skill[];
}

export async function getSkill(slug: string): Promise<Skill | undefined> {
  return (skills as Skill[]).find((s) => s.slug === slug);
}

/**
 * 产品图是 public/ 下的普通静态文件，next/image 在静态导出下不会自动加 basePath，
 * 这里统一在服务端读数据时补上，客户端组件拿到的就是可直接用的地址。
 */
const ASSET_BASE = process.env.NEXT_BASE_PATH ?? "";

function withAsset(h: Hardware): Hardware {
  return h.image ? { ...h, image: `${ASSET_BASE}${h.image}` } : h;
}

export async function getHardware(): Promise<Hardware[]> {
  return (hardware as Hardware[]).map(withAsset);
}

export async function getHardwareItem(slug: string): Promise<Hardware | undefined> {
  const found = (hardware as Hardware[]).find((h) => h.slug === slug);
  return found ? withAsset(found) : undefined;
}
