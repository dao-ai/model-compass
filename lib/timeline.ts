import type { Model } from "@/lib/types";

export type Region = "cn" | "us" | "other";

/** 中国厂商清单 */
const CN_VENDORS = new Set([
  "阿里云",
  "DeepSeek",
  "字节跳动",
  "快手",
  "智谱 AI",
  "月之暗面",
  "MiniMax",
  "紫东太初",
  "爱诗科技",
  "商汤",
  "Sand.ai",
  "生数科技",
  "阶跃星辰",
  "智源研究院",
  "腾讯",
]);

/** 美国厂商清单；中/美都没列到的（如 Mistral、Black Forest Labs）归 other，只计入「全部」 */
const US_VENDORS = new Set([
  "Google DeepMind",
  "Google",
  "Meta",
  "OpenAI",
  "Anthropic",
  "xAI",
  "Liquid AI",
  "Physical Intelligence",
  "Genmo",
  "Cloudflare",
  "NVIDIA",
  "Amazon",
  "Midjourney",
  "ElevenLabs",
]);

export function regionOf(vendor: string): Region {
  if (CN_VENDORS.has(vendor)) return "cn";
  if (US_VENDORS.has(vendor)) return "us";
  return "other";
}

/** 一条月度数据：key 是 YYYY-MM，其余三个字段是当月新增数量 */
export type MonthPoint = {
  key: string;
  all: number;
  cn: number;
  us: number;
};

export type SeriesKey = keyof Omit<MonthPoint, "key">;

/** 三条线的口径与配色；颜色取 @theme 里的语义变量，深浅色由 data-theme 自动切换 */
export const SERIES: {
  key: SeriesKey;
  label: string;
  color: string;
  dashed: boolean;
}[] = [
  { key: "all", label: "全部", color: "var(--color-brand)", dashed: true },
  { key: "cn", label: "中国", color: "var(--color-brand-2)", dashed: false },
  { key: "us", label: "美国", color: "var(--color-open)", dashed: false },
];

function monthKey(y: number, m: number) {
  return `${y}-${String(m).padStart(2, "0")}`;
}

/** 按发布月份（releaseDate，YYYY-MM）聚合，补齐最早到最晚之间的所有月份 */
export function buildSeries(models: Model[]): MonthPoint[] {
  const counts = new Map<string, MonthPoint>();
  let minY = Infinity;
  let minM = 13;
  let maxY = -Infinity;
  let maxM = -1;

  const bump = (k: string, region: Region) => {
    let hit = counts.get(k);
    if (!hit) {
      hit = { key: k, all: 0, cn: 0, us: 0 };
      counts.set(k, hit);
    }
    hit.all += 1;
    if (region === "cn") hit.cn += 1;
    else if (region === "us") hit.us += 1;
  };

  for (const m of models) {
    const d = /^(\d{4})-(\d{2})/.exec(m.releaseDate ?? "");
    if (!d) continue;
    const y = Number(d[1]);
    const mo = Number(d[2]);
    bump(monthKey(y, mo), regionOf(m.vendor));
    if (y < minY || (y === minY && mo < minM)) {
      minY = y;
      minM = mo;
    }
    if (y > maxY || (y === maxY && mo > maxM)) {
      maxY = y;
      maxM = mo;
    }
  }

  if (!Number.isFinite(minY)) return [];

  const pts: MonthPoint[] = [];
  let y = minY;
  let mo = minM;
  while (y < maxY || (y === maxY && mo <= maxM)) {
    const k = monthKey(y, mo);
    pts.push(counts.get(k) ?? { key: k, all: 0, cn: 0, us: 0 });
    mo += 1;
    if (mo > 12) {
      mo = 1;
      y += 1;
    }
  }
  return pts;
}

/** 纵轴上界：5 个刻度能整除的「好看」整数，峰值很小时就用峰值本身 */
export function axisMax(points: MonthPoint[]) {
  const peak = Math.max(1, ...points.map((p) => p.all));
  return peak <= 5 ? peak : Math.ceil(peak / 5) * 5;
}
