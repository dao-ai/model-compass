export function formatContext(tokens: number | null): string {
  if (tokens === null) return "—";
  if (tokens >= 1_000_000) {
    const m = tokens / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `${Math.round(tokens / 1000)}K`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function monthLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月`;
}

/**
 * 硬件的「首发 / 节点」允许带说明，如 "2026-09（首批交付）"、"2024（首发）"、"2026-09-16（首批交付）"。
 * 卡片要紧凑、排序要稳定，统一取 YYYY-MM：缺月份按 1 月，晚于月份的精度截到月。
 * 原始字符串仍用于详情页展示。
 */
export function nodeMonth(value: string | null | undefined): string {
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(value ?? "");
  if (!m) return "";
  return `${m[1]}-${m[2] ?? "01"}`;
}

/**
 * 节点是否晚于「资料核对至」的月份，即尚未发生的计划节点（如 Atlas 的 2028 部署）。
 * 以核对月份作基准而不是当前时间，静态导出与客户端渲染取同一口径，避免水合差异。
 */
export function isPlannedNode(
  value: string | null | undefined,
  asOf: string,
): boolean {
  const key = nodeMonth(value);
  return key !== "" && key > asOf;
}
