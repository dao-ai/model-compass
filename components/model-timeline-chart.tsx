import type { Model } from "@/lib/types";

type Region = "cn" | "us" | "other";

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

function regionOf(vendor: string): Region {
  if (CN_VENDORS.has(vendor)) return "cn";
  if (US_VENDORS.has(vendor)) return "us";
  return "other";
}

type MonthPoint = {
  key: string;
  all: number;
  cn: number;
  us: number;
};

function monthKey(y: number, m: number) {
  return `${y}-${String(m).padStart(2, "0")}`;
}

/** 按发布月份（releaseDate，YYYY-MM）聚合，补齐最早到最晚之间的所有月份 */
function buildSeries(models: Model[]): MonthPoint[] {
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

const LINES = [
  { key: "all" as const, label: "全部", color: "var(--color-brand)", dashed: true },
  { key: "cn" as const, label: "中国", color: "var(--color-brand-2)", dashed: false },
  { key: "us" as const, label: "美国", color: "var(--color-open)", dashed: false },
];

type Geo = {
  W: number;
  H: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  /** 纵轴刻度字号（viewBox 单位） */
  tickFont: number;
  /** 横轴月份字号（viewBox 单位） */
  axisFont: number;
  /** 期望的横轴标签数量 */
  targetLabels: number;
};

/** 横轴标签位置：均匀取，末尾月份始终保留（太挤时替换掉前一个） */
function labelIndices(n: number, target: number) {
  const step = Math.max(1, Math.ceil(n / target));
  const idx: number[] = [];
  for (let i = 0; i < n; i += step) idx.push(i);
  const last = n - 1;
  const prev = idx[idx.length - 1];
  if (prev !== last) {
    if (last - prev < Math.ceil(step / 2)) idx.pop();
    idx.push(last);
  }
  return idx;
}

function ChartSvg({ points, geo, aria }: { points: MonthPoint[]; geo: Geo; aria: string }) {
  const { W, H, padL, padR, padT, padB, tickFont, axisFont, targetLabels } = geo;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const n = points.length;

  const maxCount = Math.max(1, ...points.map((p) => p.all));
  const yMax = maxCount <= 5 ? maxCount : Math.ceil(maxCount / 5) * 5;

  const x = (i: number) => padL + (i * innerW) / (n - 1);
  const y = (v: number) => padT + innerH - (v / yMax) * innerH;

  const path = (pick: (p: MonthPoint) => number) =>
    points
      .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(pick(p)).toFixed(1)}`)
      .join(" ");

  const allPath = path((p) => p.all);
  const baseY = (padT + innerH).toFixed(1);
  const areaPath = `${allPath} L${x(n - 1).toFixed(1)},${baseY} L${x(0).toFixed(1)},${baseY} Z`;

  const ticks = Array.from({ length: 5 }, (_, i) => Math.round((yMax / 4) * i));
  const labelIdx = labelIndices(n, targetLabels);
  const gid = `tl-fill-${W}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={aria}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--color-brand)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 网格线与纵轴刻度 */}
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={padL}
            x2={W - padR}
            y1={y(t)}
            y2={y(t)}
            stroke="var(--color-line)"
            strokeDasharray="3 4"
            strokeOpacity="0.6"
          />
          <text
            x={padL - 6}
            y={y(t) + tickFont * 0.35}
            textAnchor="end"
            fontSize={tickFont}
            fill="var(--color-dim)"
          >
            {t}
          </text>
        </g>
      ))}

      {/* 全部：浅面积 + 虚线，作两条地区线的总量参照 */}
      <path d={areaPath} fill={`url(#${gid})`} />
      <path
        d={allPath}
        fill="none"
        stroke="var(--color-brand)"
        strokeWidth="1.6"
        strokeDasharray="5 4"
        strokeOpacity="0.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* 中国 / 美国：实线 + 节点 */}
      {LINES.filter((l) => !l.dashed).map((l) => (
        <g key={l.key}>
          <path
            d={path((p) => p[l.key])}
            fill="none"
            stroke={l.color}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((p, i) => {
            const v = p[l.key];
            if (v === 0) return null;
            return (
              <circle
                key={p.key}
                cx={x(i)}
                cy={y(v)}
                r="3"
                fill="var(--color-panel)"
                stroke={l.color}
                strokeWidth="2"
              >
                <title>{`${p.key} · ${l.label}新增 ${v} 个模型`}</title>
              </circle>
            );
          })}
        </g>
      ))}

      {/* 横轴月份 */}
      {labelIdx.map((i) => (
        <text
          key={points[i].key}
          x={x(i)}
          y={H - 6}
          textAnchor="middle"
          fontSize={axisFont}
          fill="var(--color-dim)"
        >
          {points[i].key}
        </text>
      ))}
    </svg>
  );
}

export function ModelTimelineChart({ models }: { models: Model[] }) {
  const points = buildSeries(models);
  if (points.length === 0) return null;

  // 窄屏与宽屏各用一套几何：SVG 内文字会随 viewBox 缩放，
  // 只在宽屏用 1000 宽的坐标系，窄屏另给一套小坐标系才不会把字缩成几像素
  const wide: Geo = {
    W: 1000,
    H: 340,
    padL: 40,
    padR: 30,
    padT: 20,
    padB: 34,
    tickFont: 11,
    axisFont: 10,
    targetLabels: 12,
  };
  const narrow: Geo = {
    W: 470,
    H: 260,
    padL: 30,
    padR: 26,
    padT: 16,
    padB: 28,
    tickFont: 10,
    axisFont: 9,
    targetLabels: 6,
  };

  return (
    <div>
      {/* 图例 */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {LINES.map((l) => (
          <span key={l.key} className="inline-flex items-center gap-1.5 text-label text-muted">
            <span
              aria-hidden
              className="inline-block h-0.5 w-4 rounded-full"
              style={{
                background: l.color,
                backgroundImage: l.dashed
                  ? `repeating-linear-gradient(90deg, ${l.color} 0 3px, transparent 3px 5px)`
                  : undefined,
              }}
            />
            {l.label}
          </span>
        ))}
      </div>

      <div className="md:hidden">
        <ChartSvg points={points} geo={narrow} aria="新增模型时间曲线图（全部 / 中国 / 美国）" />
      </div>
      <div className="hidden md:block">
        <ChartSvg points={points} geo={wide} aria="新增模型时间曲线图（全部 / 中国 / 美国）" />
      </div>
    </div>
  );
}
