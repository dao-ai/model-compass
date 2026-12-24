"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { SERIES, axisMax, type MonthPoint } from "@/lib/timeline";

const AXIS_COLOR = "var(--color-dim)";
const GRID_COLOR = "var(--color-line)";
const FILL_ID = "timeline-all-fill";

/** 三条线的数据点悬停气泡：值口径与图例一致，直接读原始数据行 */
function ChartTooltip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as MonthPoint | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-line bg-panel px-3 py-2 shadow-lg">
      <div className="mb-1.5 font-mono text-label text-dim">{row.key}</div>
      <ul className="space-y-1">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center justify-between gap-5 text-label">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <span
                aria-hidden
                className="inline-block h-0.5 w-3 rounded-full"
                style={{ background: s.color }}
              />
              {s.label}
            </span>
            <span className="font-mono text-fg">{row[s.key]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TimelineChartView({ points }: { points: MonthPoint[] }) {
  const yMax = axisMax(points);
  const yTicks = Array.from({ length: 5 }, (_, i) => Math.round((yMax / 4) * i));

  return (
    <div>
      {/* 图例：虚线用 repeating-linear-gradient 画，和线型对得上 */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-label text-muted">
            <span
              aria-hidden
              className="inline-block h-0.5 w-4 rounded-full"
              style={{
                background: s.color,
                backgroundImage: s.dashed
                  ? `repeating-linear-gradient(90deg, ${s.color} 0 3px, transparent 3px 5px)`
                  : undefined,
              }}
            />
            {s.label}
          </span>
        ))}
      </div>

      {/* 高度写死在容器上：ResponsiveContainer 量父级尺寸，父级必须有确定高度 */}
      <div className="h-[260px] w-full md:h-[320px]">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 720, height: 320 }}
        >
          <ComposedChart
            data={points}
            margin={{ top: 8, right: 18, bottom: 4, left: 0 }}
            accessibilityLayer
          >
            <defs>
              <linearGradient id={FILL_ID} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-brand)" stopOpacity={0.14} />
                <stop offset="100%" stopColor="var(--color-brand)" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              vertical={false}
              stroke={GRID_COLOR}
              strokeDasharray="3 4"
              strokeOpacity={0.6}
            />

            <XAxis
              dataKey="key"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={28}
              interval="preserveStartEnd"
              tick={{ fontSize: 10, fill: AXIS_COLOR }}
            />
            <YAxis
              domain={[0, yMax]}
              ticks={yTicks}
              width={30}
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: AXIS_COLOR }}
            />

            <Tooltip
              content={ChartTooltip}
              cursor={{ stroke: GRID_COLOR, strokeDasharray: "3 4" }}
              isAnimationActive={false}
            />

            {/* 全部：浅面积 + 虚线，作两条地区线的总量参照 */}
            <Area
              type="linear"
              dataKey="all"
              stroke="var(--color-brand)"
              strokeWidth={1.6}
              strokeDasharray="5 4"
              strokeOpacity={0.7}
              fill={`url(#${FILL_ID})`}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="cn"
              stroke="var(--color-brand-2)"
              strokeWidth={2.2}
              dot={false}
              activeDot={{ r: 4, fill: "var(--color-panel)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="us"
              stroke="var(--color-open)"
              strokeWidth={2.2}
              dot={false}
              activeDot={{ r: 4, fill: "var(--color-panel)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
