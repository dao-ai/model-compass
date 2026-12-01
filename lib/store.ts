/**
 * 数据访问层。
 *
 * 页面从这里拿数据，而不是直接 import data/*.json：
 * 数据库是运行时的唯一真源，JSON 只作为「库为空或读不到」时的兜底种子，
 * 这样即使忘了 seed，站点也不会白屏。
 */
import modelsSeed from "@/data/models.json";
import agentsSeed from "@/data/agents.json";
import newsSeed from "@/data/news.json";
import resourcesSeed from "@/data/resources.json";
import type { AgentProduct, Model, NewsItem, Resource } from "@/lib/types";
import { prisma } from "@/lib/db";

export type Kind = "model" | "agent" | "news" | "resource";

export const KIND_LABELS: Record<Kind, string> = {
  model: "模型",
  agent: "Agent",
  news: "资讯",
  resource: "资源",
};

const SEEDS: Record<Kind, unknown[]> = {
  model: modelsSeed,
  agent: agentsSeed,
  news: newsSeed,
  resource: resourcesSeed,
};

/** 主键用的稳定标识：资讯/资源原本就有 id，模型与 Agent 用 slug */
function keyOf(kind: Kind, item: Record<string, unknown>): string {
  if (kind === "news" || kind === "resource") return String(item.id ?? item.slug ?? "");
  return String(item.slug ?? item.id ?? "");
}

function titleOf(kind: Kind, item: Record<string, unknown>): string {
  if (kind === "news") return String(item.title ?? "");
  return String(item.name ?? item.title ?? "");
}

function dateOf(kind: Kind, item: Record<string, unknown>): string {
  if (kind === "news") return String(item.date ?? "");
  if (kind === "model") return String(item.releaseDate ?? "");
  if (kind === "agent") return String(item.releaseDate ?? "");
  return "";
}

async function readKind<T>(kind: Kind): Promise<T[]> {
  try {
    const rows = await prisma.entry.findMany({
      where: { kind },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
    if (rows.length > 0) return rows.map((r) => JSON.parse(r.data) as T);
  } catch (error) {
    console.warn(`[store] 读取 ${kind} 失败，回退到种子数据：`, (error as Error).message);
  }
  return SEEDS[kind] as T[];
}

export async function getModels(): Promise<Model[]> {
  return readKind<Model>("model");
}

export async function getModel(slug: string): Promise<Model | undefined> {
  return (await getModels()).find((m) => m.slug === slug);
}

export async function getAgents(): Promise<AgentProduct[]> {
  return readKind<AgentProduct>("agent");
}

export async function getAgent(slug: string): Promise<AgentProduct | undefined> {
  return (await getAgents()).find((a) => a.slug === slug);
}

export async function getManualNews(): Promise<NewsItem[]> {
  return readKind<NewsItem>("news");
}

export async function getResources(): Promise<Resource[]> {
  return readKind<Resource>("resource");
}

/** 后台列表：返回原始行，便于显示更新时间 */
export async function listEntries(kind: Kind) {
  try {
    return await prisma.entry.findMany({
      where: { kind },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
  } catch {
    return [];
  }
}

export async function getEntry(kind: Kind, slug: string) {
  try {
    return await prisma.entry.findFirst({ where: { kind, slug } });
  } catch {
    return null;
  }
}

export async function saveEntry(
  kind: Kind,
  slug: string,
  payload: Record<string, unknown>,
  previousSlug?: string,
) {
  const id = `${kind}:${slug}`;
  const data = JSON.stringify(payload);
  const existing = await getEntry(kind, previousSlug || slug);
  const order = existing?.order ?? (await nextOrder(kind));

  if (existing && existing.id !== id) {
    await prisma.entry.delete({ where: { id: existing.id } });
  }

  return prisma.entry.upsert({
    where: { id },
    create: {
      id,
      kind,
      slug,
      title: titleOf(kind, payload),
      date: dateOf(kind, payload),
      order,
      data,
    },
    update: { title: titleOf(kind, payload), date: dateOf(kind, payload), data },
  });
}

export async function deleteEntry(kind: Kind, slug: string) {
  return prisma.entry.deleteMany({ where: { id: `${kind}:${slug}` } });
}

async function nextOrder(kind: Kind) {
  const max = await prisma.entry.aggregate({ where: { kind }, _max: { order: true } });
  return (max._max.order ?? 0) + 1;
}

/** 把种子数据灌进库（幂等，已有的不覆盖） */
export async function seedDatabase({ force = false } = {}) {
  const kinds = Object.keys(SEEDS) as Kind[];
  let created = 0;
  for (const kind of kinds) {
    const items = SEEDS[kind] as Record<string, unknown>[];
    for (const [index, item] of items.entries()) {
      const slug = keyOf(kind, item);
      if (!slug) continue;
      const id = `${kind}:${slug}`;
      const exists = force ? null : await prisma.entry.findUnique({ where: { id } });
      if (exists) continue;
      await prisma.entry.upsert({
        where: { id },
        create: {
          id,
          kind,
          slug,
          title: titleOf(kind, item),
          date: dateOf(kind, item),
          order: index,
          data: JSON.stringify(item),
        },
        update: {
          title: titleOf(kind, item),
          date: dateOf(kind, item),
          order: index,
          data: JSON.stringify(item),
        },
      });
      created += 1;
    }
  }
  return { created };
}
