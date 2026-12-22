import type { Model } from "@/lib/types";

type MonthPoint = {
  key: string;
  count: number;
};

function monthKey(y: number, m: number) {
  return `${y}-${String(m).padStart(2, "0")}`;
}

/** 按发布月份（releaseDate，YYYY-MM）聚合，补齐最早到最晚之间的所有月份 */
function buildSeries(models: Model[]): MonthPoint[] {
  const counts = new Map<string, number>();
  let minY = Infinity;
  let minM = 13;
  let maxY = -Infinity;
  let maxM = -1;

  for (const m of models) {
    const d = /^(\d{4})-(\d{2})/.exec(m.releaseDate ?? "");
    if (!d) continue;
    const y = Number(d[1]);
    const mo = Number(d[2]);
    const k = monthKey(y, mo);
    counts.set(k, (counts.get(k) ?? 0) + 1);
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
    pts.push({ key: k, count: counts.get(k) ?? 0 });
    mo += 1;
    if (mo > 12) {
      mo = 1;
      y += 1;
    }
  }
  return pts;
}

export function ModelTimelineChart({ models }: { models: Model[] }) {
  const points = buildSeries(models);
  if (points.length === 0) return null;

  const W = 1000;
  const H = 320;
  const padL = 40;
  const padR = 20;
  const padT = 24;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const n = points.length;
  const maxCount = Math.max(1, ...points.map((p) => p.count));
  const yMax = maxCount <= 5 ? maxCount : Math.ceil(maxCount / 5) * 5;

  const x = (i: number) => padL + (i * innerW) / (n - 1);
  const y = (v: number) => padT + innerH - (v / yMax) * innerH;

  // 折线与面积路径
  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.count).toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L${x(n - 1).toFixed(1)},${(padT + innerH).toFixed(1)} L${x(0).toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

  // 纵轴刻度：0 到 yMax 分 4 档
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round((yMax / 4) * i));
  // 横轴标签：避免拥挤，均匀取约 12 个标签
  const labelStep = Math.max(1, Math.ceil(n / 12));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="新增模型时间曲线图"
    >
      <defs>
        <linearGradient id="timeline-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--color-brand)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 横向网格线与纵轴刻度 */}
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
            x={padL - 8}
            y={y(t) + 3.5}
            textAnchor="end"
            fill="var(--color-dim)"
            fontSize="11"
          >
            {t}
          </text>
        </g>
      ))}

      {/* 面积 + 折线 */}
      <path d={areaPath} fill="url(#timeline-fill)" />
      <path
        d={linePath}
        fill="none"
        stroke="var(--color-brand)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* 节点与数值 */}
      {points.map((p, i) => {
        if (p.count === 0) return null;
        return (
          <g key={p.key}>
            <circle
              cx={x(i)}
              cy={y(p.count)}
              r="3.5"
              fill="var(--color-panel)"
              stroke="var(--color-brand)"
              strokeWidth="2"
            >
              <title>{`${p.key} · 新增 ${p.count} 个模型`}</title>
            </circle>
            <text
              x={x(i)}
              y={y(p.count) - 9}
              textAnchor="middle"
              fontSize="10"
              fill="var(--color-muted)"
            >
              {p.count}
            </text>
          </g>
        );
      })}

      {/* 横轴月份标签 */}
      {points.map((p, i) => {
        if (i % labelStep !== 0 && i !== n - 1) return null;
        return (
          <text
            key={p.key}
            x={x(i)}
            y={H - 12}
            textAnchor="middle"
            fontSize="10"
            fill="var(--color-dim)"
          >
            {p.key}
          </text>
        );
      })}
    </svg>
  );
}
