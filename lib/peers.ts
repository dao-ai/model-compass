import type { Model } from "./types";

const ts = (d: string) => {
  const t = new Date(d).getTime();
  return Number.isNaN(t) ? 0 : t;
};

/** 新一代优先，已停用垫底 */
export function byNewest(a: Model, b: Model) {
  const rank = (m: Model) => (m.tags.includes("已停用") ? 1 : 0);
  return rank(a) - rank(b) || b.releaseDate.localeCompare(a.releaseDate);
}

/**
 * 同代竞品：先按「发布年份相同 + 发布日期最接近」，同类型才有可比性。
 * 详情页与对比页共用这一套口径。
 */
export function pickPeers(models: Model[], current: Model, limit = 5): Model[] {
  const year = current.releaseDate.slice(0, 4);
  const t = ts(current.releaseDate);
  return models
    .filter((m) => m.slug !== current.slug && m.type === current.type)
    .map((m) => ({
      m,
      far: m.releaseDate.startsWith(year) ? 0 : 1,
      gap: t ? Math.abs(ts(m.releaseDate) - t) : 0,
    }))
    .sort((a, b) => a.far - b.far || a.gap - b.gap || byNewest(a.m, b.m))
    .slice(0, limit)
    .map((x) => x.m);
}

/** 只在双方都有该项跑分时比较，返回当前模型相对竞品的平均差（正数=当前更强） */
export function benchDelta(current: Model, peer: Model): number | null {
  const shared = (current.benchmarks ?? []).filter((b) =>
    peer.benchmarks?.some((p) => p.name === b.name),
  );
  if (!shared.length) return null;
  let sum = 0;
  for (const b of shared) {
    const p = peer.benchmarks!.find((x) => x.name === b.name)!;
    sum += b.score - p.score;
  }
  return Math.round((sum / shared.length) * 10) / 10;
}
