import type { Model } from "@/lib/types";
import { buildSeries } from "@/lib/timeline";
import { TimelineChartView } from "@/components/timeline-chart-view";

/**
 * 服务端只做聚合：把 models 算成月度点位再交给客户端图表，
 * 避免为了一张图把整份 models.json 序列化进首屏 RSC 载荷。
 */
export function ModelTimelineChart({ models }: { models: Model[] }) {
  const points = buildSeries(models);
  if (points.length === 0) return null;
  return <TimelineChartView points={points} />;
}
